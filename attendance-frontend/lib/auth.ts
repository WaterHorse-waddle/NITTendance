import Cookies from "js-cookie"

export function saveUser(roll: string, name: string, batch: string) {
  Cookies.set("roll_no", roll, { expires: 7 })
  Cookies.set("name", name, { expires: 7 })
  Cookies.set("batch", batch, { expires: 7 })
}

export function getUser() {
  return {
    roll_no: Cookies.get("roll_no") || "",
    name: Cookies.get("name") || "",
    batch: Cookies.get("batch") || ""
  }
}

export function clearUser() {
  Cookies.remove("roll_no")
  Cookies.remove("name")
  Cookies.remove("batch")
}