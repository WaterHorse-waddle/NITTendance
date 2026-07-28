from fastapi import APIRouter, HTTPException
from fastapi.responses import RedirectResponse
import httpx
import os
from dotenv import load_dotenv
from database import supabase
from pydantic import BaseModel
from fastapi import Depends
from services.authz import create_access_token, get_current_user

load_dotenv()

router = APIRouter(prefix="/auth", tags=["auth"])

DAUTH_CLIENT_ID = os.getenv("DAUTH_CLIENT_ID")
DAUTH_CLIENT_SECRET = os.getenv("DAUTH_CLIENT_SECRET")
DAUTH_REDIRECT_URI = os.getenv("DAUTH_REDIRECT_URI")
SECRET_KEY = os.getenv("SECRET_KEY")

DAUTH_AUTHORIZE_URL = "https://auth.delta.nitt.edu/authorize"
DAUTH_TOKEN_URL = "https://auth.delta.nitt.edu/api/oauth/token"

class PasskeyRequest(BaseModel):
    roll_no: str
    passkey: str

@router.get("/login")
def login(role: str = "student"):
    params = (
        f"?client_id={DAUTH_CLIENT_ID}"
        f"&redirect_uri={DAUTH_REDIRECT_URI}"
        f"&response_type=code"
        f"&grant_type=authorization_code"
        f"&scope=user"
        f"&state={role}"
    )
    return RedirectResponse(DAUTH_AUTHORIZE_URL + params)

@router.get("/callback")
async def callback(code: str, state: str = "student"):
    async with httpx.AsyncClient() as client:
        token_response = await client.post(
            DAUTH_TOKEN_URL,
            data={
                "client_id": DAUTH_CLIENT_ID,
                "client_secret": DAUTH_CLIENT_SECRET,
                "code": code,
                "redirect_uri": DAUTH_REDIRECT_URI,
                "grant_type": "authorization_code"
            }
        )
        token_data = token_response.json()
        access_token = token_data.get("access_token")

        if not access_token:
            raise HTTPException(status_code=400, detail="Failed to get access token")

        user_response = await client.post(
            "https://auth.delta.nitt.edu/api/resources/user",
            headers={"Authorization": f"Bearer {access_token}"}
        )
        user_data = user_response.json()

    name = user_data.get("name", "")
    email = user_data.get("email", "")
    batch = user_data.get("batch", "")
    dauth_id = str(user_data.get("id", ""))
    roll_no = email.split("@")[0]

    existing = supabase.table("users").select("*").eq("roll_no", roll_no).execute()

    if not existing.data:
        supabase.table("users").insert({
            "roll_no": roll_no,
            "name": name,
            "section": "A",
            "role": "student",
            "dauth_id": dauth_id
        }).execute()

    # Use the role selected on login page
    selected_role = state

    db_user = supabase.table("users").select("id, role").eq("roll_no", roll_no).execute()
    actual_role = db_user.data[0]["role"] if db_user.data else "student"
    token = create_access_token(roll_no=roll_no, role=actual_role, dauth_id=dauth_id)

    if selected_role == "cr":
        # Check if already verified CR
        if actual_role == "cr":
            # Already a verified CR — go straight to CR dashboard
            return RedirectResponse(
                f"https://nittendance.vercel.app/cr?roll={roll_no}&name={name}&batch={batch}&token={token}"
            )
        else:
            # Not yet verified — go to passkey page
            return RedirectResponse(
                f"https://nittendance.vercel.app/cr-verify?roll={roll_no}&name={name}&batch={batch}&token={token}"
            )
    else:
        # Student flow — always go to student dashboard
        return RedirectResponse(
            f"https://nittendance.vercel.app/student?roll={roll_no}&name={name}&batch={batch}&token={token}"
        )
@router.post("/verify-cr")
def verify_cr(payload: PasskeyRequest, current_user: dict = Depends(get_current_user)):
    if payload.roll_no != current_user.get("roll_no"):
        raise HTTPException(status_code=403, detail="Forbidden")

    result = supabase.table("cr_passkeys").select("*").eq("passkey", payload.passkey).execute()
    
    if not result.data:
        raise HTTPException(status_code=401, detail="Invalid passkey")
    
    supabase.table("users").update({"role": "cr"}).eq("id", current_user["id"]).execute()
    
    return {"status": "verified", "role": "cr"}