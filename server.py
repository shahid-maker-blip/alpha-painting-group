
"""
====================================================
ALPHA PAINTING GROUP
FastAPI Backend
====================================================

Features:
1. Serves all website pages.
2. Serves CSS, JavaScript and images.
3. Receives contact form enquiries.
4. Validates submitted information.
5. Stores enquiries in data/enquiries.jsonl.
"""

import json
import re

from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field


# ==================================================
# 1. APPLICATION CONFIGURATION
# ==================================================

BASE_DIR = Path(__file__).resolve().parent

ASSETS_DIR = BASE_DIR / "assets"
DATA_DIR = BASE_DIR / "data"
ENQUIRIES_FILE = DATA_DIR / "enquiries.jsonl"

DATA_DIR.mkdir(exist_ok=True)

app = FastAPI(
    title="Alpha Painting Group",
    description="Website backend and contact enquiry API",
    version="1.0.0"
)


# ==================================================
# 2. STATIC FILES
# ==================================================

app.mount(
    "/assets",
    StaticFiles(directory=str(ASSETS_DIR)),
    name="assets"
)


# ==================================================
# 3. WEBSITE PAGE ROUTES
# ==================================================

PAGES = {
    "home": "index.html",
    "about": "about.html",
    "projects": "projects.html",
    "testimonials": "testimonials.html",
    "blog": "blog.html",
    "contact": "contact.html",
    "sidebar": "sidebar.html"
}


def get_page(filename: str):
    """Return a website HTML page."""

    page_path = BASE_DIR / filename

    if not page_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Website page not found."
        )

    return FileResponse(page_path)


@app.get("/", response_class=FileResponse)
async def home():
    return get_page(PAGES["home"])


@app.get("/about", response_class=FileResponse)
async def about():
    return get_page(PAGES["about"])


@app.get("/projects", response_class=FileResponse)
async def projects():
    return get_page(PAGES["projects"])


@app.get("/testimonials", response_class=FileResponse)
async def testimonials():
    return get_page(PAGES["testimonials"])


@app.get("/blog", response_class=FileResponse)
async def blog():
    return get_page(PAGES["blog"])


@app.get("/contact", response_class=FileResponse)
async def contact():
    return get_page(PAGES["contact"])


@app.get("/sidebar", response_class=FileResponse)
async def sidebar():
    return get_page(PAGES["sidebar"])


# Also support direct HTML filenames.

@app.get("/{page_name}.html", response_class=FileResponse)
async def html_pages(page_name: str):

    filename = f"{page_name}.html"

    if filename not in PAGES.values():
        raise HTTPException(
            status_code=404,
            detail="Page not found."
        )

    return get_page(filename)


# ==================================================
# 4. CONTACT FORM DATA MODEL
# ==================================================

class ContactEnquiry(BaseModel):

    name: str = Field(
        min_length=2,
        max_length=100
    )

    email: str = Field(
        min_length=5,
        max_length=150
    )

    phone: str = Field(
        default="",
        max_length=30
    )

    service: str = Field(
        min_length=2,
        max_length=100
    )

    message: str = Field(
        min_length=10,
        max_length=3000
    )


# ==================================================
# 5. EMAIL VALIDATION
# ==================================================

def validate_email(email: str) -> bool:

    pattern = (
        r"^[A-Za-z0-9._%+-]+"
        r"@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$"
    )

    return bool(re.fullmatch(pattern, email.strip()))


# ==================================================
# 6. SAVE CUSTOMER ENQUIRIES
# ==================================================

def save_enquiry(enquiry: ContactEnquiry):
    """Save one enquiry as a JSON Lines record."""

    record = {
        "name": enquiry.name.strip(),
        "email": enquiry.email.strip(),
        "phone": enquiry.phone.strip(),
        "service": enquiry.service.strip(),
        "message": enquiry.message.strip(),
        "submitted_at": datetime.now(
            timezone.utc
        ).isoformat()
    }

    with ENQUIRIES_FILE.open(
        "a",
        encoding="utf-8"
    ) as file:

        file.write(
            json.dumps(record, ensure_ascii=False) + "\n"
        )

    return record


# ==================================================
# 7. CONTACT FORM API
# ==================================================

@app.post("/api/contact")
async def submit_contact_form(enquiry: ContactEnquiry):

    # Validate required text fields.

    if not enquiry.name.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter your name."
        )

    if not validate_email(enquiry.email):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address."
        )

    if not enquiry.message.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter your project details."
        )

    try:

        saved_record = save_enquiry(enquiry)

        return {
            "success": True,
            "message": "Your enquiry has been received.",
            "submitted_at": saved_record["submitted_at"]
        }

    except OSError:

        raise HTTPException(
            status_code=500,
            detail="Unable to save your enquiry. Please try again."
        )


# ==================================================
# 8. HEALTH CHECK
# ==================================================

@app.get("/api/health")
async def health_check():

    return {
        "status": "online",
        "application": "Alpha Painting Group",
        "backend": "FastAPI",
        "version": "1.0.0"
    }


# ==================================================
# 9. APPLICATION INFORMATION
# ==================================================

@app.get("/api")
async def api_information():

    return {
        "application": "Alpha Painting Group",
        "description": "Website backend API",
        "available_endpoints": [
            "/api/health",
            "/api/contact",
            "/docs"
        ]
    }


# ==================================================
# END OF APPLICATION
# ==================================================
