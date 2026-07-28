import unittest
from copy import deepcopy

from fastapi import HTTPException

from routers import attendance, cr
from services import authz


class FakeResult:
    def __init__(self, data):
        self.data = data


class FakeQuery:
    def __init__(self, store, table_name):
        self.store = store
        self.table_name = table_name
        self.action = "select"
        self.payload = None
        self.filters = []
        self.order_by = None
        self.limit_value = None

    def select(self, *_args):
        self.action = "select"
        return self

    def eq(self, key, value):
        self.filters.append(("eq", key, value))
        return self

    def lte(self, key, value):
        self.filters.append(("lte", key, value))
        return self

    def order(self, key, desc=False):
        self.order_by = (key, desc)
        return self

    def limit(self, value):
        self.limit_value = value
        return self

    def update(self, payload):
        self.action = "update"
        self.payload = payload
        return self

    def insert(self, payload):
        self.action = "insert"
        self.payload = payload
        return self

    def delete(self):
        self.action = "delete"
        return self

    def _matches(self, row):
        for op, key, value in self.filters:
            cell = row.get(key)
            if op == "eq" and cell != value:
                return False
            if op == "lte" and cell > value:
                return False
        return True

    def execute(self):
        rows = self.store[self.table_name]
        matched = [row for row in rows if self._matches(row)]

        if self.action == "select":
            result = deepcopy(matched)
            if self.order_by:
                key, desc = self.order_by
                result.sort(key=lambda item: item.get(key), reverse=desc)
            if self.limit_value is not None:
                result = result[: self.limit_value]
            return FakeResult(result)

        if self.action == "update":
            for row in matched:
                row.update(self.payload)
            return FakeResult(deepcopy(matched))

        if self.action == "delete":
            self.store[self.table_name] = [row for row in rows if not self._matches(row)]
            return FakeResult(deepcopy(matched))

        if self.action == "insert":
            payload_rows = self.payload if isinstance(self.payload, list) else [self.payload]
            for payload_row in payload_rows:
                row = deepcopy(payload_row)
                if "id" not in row:
                    row["id"] = f"{self.table_name}-{len(self.store[self.table_name]) + 1}"
                self.store[self.table_name].append(row)
            return FakeResult(deepcopy(payload_rows))

        return FakeResult([])


class FakeSupabase:
    def __init__(self, store):
        self.store = store

    def table(self, table_name):
        if table_name not in self.store:
            self.store[table_name] = []
        return FakeQuery(self.store, table_name)


class TestIDORProtections(unittest.TestCase):
    def setUp(self):
        self.store = {
            "users": [
                {"id": "student-a", "roll_no": "21A", "role": "student", "section": "A", "name": "A"},
                {"id": "student-b", "roll_no": "21B", "role": "student", "section": "B", "name": "B"},
                {"id": "cr-a", "roll_no": "21CR", "role": "cr", "section": "A", "name": "CR A"},
                {"id": "faculty-a", "roll_no": "21FAC", "role": "faculty", "section": "A", "name": "FAC A"},
                {"id": "admin", "roll_no": "21ADM", "role": "admin", "section": "Z", "name": "ADM"},
            ],
            "attendance_records": [
                {"id": "rec-a", "user_id": "student-a", "date": "2026-07-01", "period_no": 1, "subject": "Math", "status": "present"},
                {"id": "rec-b", "user_id": "student-b", "date": "2026-07-01", "period_no": 1, "subject": "Math", "status": "absent"},
            ],
            "academic_calendar": [],
            "announcements": [],
            "section_timetable": [{"id": "slot-1", "section": "A", "day_of_week": "Monday", "period_no": 1, "subject": "Math", "start_time": "09:00", "end_time": "09:50"}],
        }
        self.fake_supabase = FakeSupabase(self.store)

        self.original_authz_supabase = authz.supabase
        self.original_attendance_supabase = attendance.supabase
        self.original_cr_supabase = cr.supabase
        authz.supabase = self.fake_supabase
        attendance.supabase = self.fake_supabase
        cr.supabase = self.fake_supabase

    def tearDown(self):
        authz.supabase = self.original_authz_supabase
        attendance.supabase = self.original_attendance_supabase
        cr.supabase = self.original_cr_supabase

    def test_student_cannot_read_other_student_summary(self):
        current_user = {"id": "student-a", "roll_no": "21A", "role": "student", "section": "A"}
        with self.assertRaises(HTTPException) as exc:
            attendance.get_summary("21B", current_user=current_user)
        self.assertEqual(exc.exception.status_code, 403)

    def test_student_cannot_update_other_student_attendance(self):
        current_user = {"id": "student-a", "roll_no": "21A", "role": "student", "section": "A"}
        payload = attendance.MarkAttendanceRequest(
            user_id="21B",
            date="2026-07-01",
            period_no=1,
            subject="Math",
            status="present",
        )
        with self.assertRaises(HTTPException) as exc:
            attendance.mark_attendance(payload, current_user=current_user)
        self.assertEqual(exc.exception.status_code, 403)

    def test_cr_cannot_delete_other_section_timetable(self):
        current_user = {"id": "cr-a", "roll_no": "21CR", "role": "cr", "section": "A"}
        payload = cr.SaveSectionTimetableRequest(section="B", slots=[])
        with self.assertRaises(HTTPException) as exc:
            cr.save_section_timetable(payload, current_user=current_user)
        self.assertEqual(exc.exception.status_code, 403)

    def test_faculty_cannot_access_outside_section(self):
        current_user = {"id": "faculty-a", "roll_no": "21FAC", "role": "faculty", "section": "A"}
        with self.assertRaises(HTTPException) as exc:
            cr.get_section_students("B", current_user=current_user)
        self.assertEqual(exc.exception.status_code, 403)

    def test_authorized_student_keeps_own_summary_access(self):
        current_user = {"id": "student-a", "roll_no": "21A", "role": "student", "section": "A"}
        summary = attendance.get_summary("21A", current_user=current_user)
        self.assertEqual(summary["total_held"], 1)
        self.assertEqual(summary["total_present"], 1)


if __name__ == "__main__":
    unittest.main()
