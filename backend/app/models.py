from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

UserRole = Literal["passenger", "owner"]
LanguageCode = Literal["en", "ta", "hi"]
DataSourceType = Literal["authorised_api", "owner_update", "verified_data", "demo_data"]
AvailabilityStatus = Literal["available", "sold_out"]
RestaurantStatus = Literal["open", "closed"]


class RegisterPassengerRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=6, max_length=128)
    preferred_language: LanguageCode = "en"
    airport: Optional[str] = "MAA - Chennai International Airport"
    terminal: Optional[str] = "T1"
    gate: Optional[str] = ""
    boarding_time: Optional[str] = ""
    budget: Optional[int] = 400
    veg_preference: Optional[Literal["all", "veg", "non_veg"]] = "all"
    dietary_requirements: List[str] = Field(default_factory=list)
    preferred_cuisines: List[str] = Field(default_factory=list)


class RegisterOwnerRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=6, max_length=128)
    preferred_language: LanguageCode = "en"
    restaurant_name: str = Field(..., min_length=2, max_length=120)
    airport: str = Field(..., min_length=2, max_length=120)
    terminal: str = Field(..., min_length=1, max_length=40)
    shop_location: str = Field(..., min_length=2, max_length=200)
    contact_phone: Optional[str] = ""
    cuisine_type: str = Field(..., min_length=2, max_length=120)
    opening_hours: str = "06:00 - 23:00"
    description: Optional[str] = ""
    logo_url: Optional[str] = ""
    image_url: Optional[str] = ""


class LoginRequest(BaseModel):
    email: str
    password: str
    role: Optional[UserRole] = None


class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    preferred_language: Optional[LanguageCode] = None
    airport: Optional[str] = None
    terminal: Optional[str] = None
    gate: Optional[str] = None
    boarding_time: Optional[str] = None
    budget: Optional[int] = None
    veg_preference: Optional[Literal["all", "veg", "non_veg"]] = None
    dietary_requirements: Optional[List[str]] = None
    preferred_cuisines: Optional[List[str]] = None


class RestaurantUpdateRequest(BaseModel):
    name: Optional[str] = None
    airport: Optional[str] = None
    terminal: Optional[str] = None
    shop_location: Optional[str] = None
    contact_phone: Optional[str] = None
    cuisine_type: Optional[str] = None
    opening_hours: Optional[str] = None
    description: Optional[str] = None
    logo_url: Optional[str] = None
    image_url: Optional[str] = None
    status: Optional[RestaurantStatus] = None
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class CategoryCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)


class MenuItemCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    category: str = Field(..., min_length=1, max_length=80)
    description: Optional[str] = ""
    price: float = Field(..., gt=0)
    image_url: Optional[str] = ""
    is_veg: bool = True
    dietary_labels: List[str] = Field(default_factory=list)
    availability: AvailabilityStatus = "available"
    spicy_level: Optional[Literal["mild", "medium", "spicy"]] = "mild"
    prep_time_minutes: Optional[int] = 10


class MenuItemUpdateRequest(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = Field(default=None, gt=0)
    image_url: Optional[str] = None
    is_veg: Optional[bool] = None
    dietary_labels: Optional[List[str]] = None
    availability: Optional[AvailabilityStatus] = None
    spicy_level: Optional[Literal["mild", "medium", "spicy"]] = None
    prep_time_minutes: Optional[int] = None


class BulkAvailabilityRequest(BaseModel):
    item_ids: List[str]
    availability: AvailabilityStatus


class MealMateProfileRequest(BaseModel):
    bio: Optional[str] = ""
    budget: int = Field(..., gt=0)
    veg_preference: Literal["all", "veg", "non_veg"] = "all"
    preferred_cuisines: List[str] = Field(default_factory=list)
    preferred_language: LanguageCode = "en"
    airport: str = "MAA - Chennai International Airport"
    terminal: str = "T1"
    available_time: str = "Next 45 minutes"
    is_active: bool = True
    show_terminal_only: bool = True


class MatchRequestCreate(BaseModel):
    target_user_id: str
    message: Optional[str] = ""


class MatchRequestRespond(BaseModel):
    action: Literal["accept", "reject"]


class MessageCreateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000)


class TranslateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    target_language: LanguageCode


class BlockReportRequest(BaseModel):
    target_user_id: str
    action: Literal["block", "report"]
    reason: Optional[str] = ""


class AiChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1500)
    language: Optional[LanguageCode] = None
    conversation_history: List[Dict[str, str]] = Field(default_factory=list)


class NaturalSearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    airport: Optional[str] = None
    language: Optional[LanguageCode] = "en"
