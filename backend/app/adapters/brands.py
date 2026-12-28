from typing import Dict, Any, List
from ..config import BRAND_API_KEYS
from ..database import utc_now
from .base import BrandAdapter


class GenericBrandAdapter(BrandAdapter):
    def __init__(self, brand_key: str, brand_name: str, api_env_name: str) -> None:
        self.brand_key = brand_key
        self.brand_name = brand_name
        self.api_env_name = api_env_name

    def is_configured(self) -> bool:
        return bool(BRAND_API_KEYS.get(self.brand_key, ""))

    def get_integration_status(self) -> Dict[str, Any]:
        configured = self.is_configured()
        return {
            "brand_key": self.brand_key,
            "brand_name": self.brand_name,
            "configured": configured,
            "data_source": "authorised_api" if configured else "demo_data",
            "status_message": (
                f"Authorised API key detected ({self.api_env_name})."
                if configured
                else f"No official {self.brand_name} API key configured ({self.api_env_name}). Showing clearly labelled demo catalogue."
            ),
            "checked_at": utc_now(),
        }

    def sync_menu(self, restaurant_id: str) -> Dict[str, Any]:
        if not self.is_configured():
            return {
                "success": False,
                "restaurant_id": restaurant_id,
                "brand_name": self.brand_name,
                "data_source": "demo_data",
                "message": (
                    f"Authorised {self.brand_name} API is not configured. "
                    "AirBite never scrapes or invents live API data. Configure "
                    f"{self.api_env_name} in backend .env or use the verified owner data workflow."
                ),
                "synced_at": None,
            }
        # Placeholder for authorised partner API client call once credentials are supplied.
        return {
            "success": True,
            "restaurant_id": restaurant_id,
            "brand_name": self.brand_name,
            "data_source": "authorised_api",
            "message": f"Connected to {self.brand_name} authorised endpoint placeholder.",
            "synced_at": utc_now(),
        }


BRAND_ADAPTERS: Dict[str, BrandAdapter] = {
    "kfc": GenericBrandAdapter("kfc", "KFC", "KFC_API_KEY"),
    "subway": GenericBrandAdapter("subway", "Subway", "SUBWAY_API_KEY"),
    "dominos": GenericBrandAdapter("dominos", "Domino's Pizza", "DOMINOS_API_KEY"),
    "mcdonalds": GenericBrandAdapter("mcdonalds", "McDonald's", "MCDONALDS_API_KEY"),
    "burger_king": GenericBrandAdapter("burger_king", "Burger King", "BURGER_KING_API_KEY"),
}


def get_all_brand_statuses() -> List[Dict[str, Any]]:
    return [adapter.get_integration_status() for adapter in BRAND_ADAPTERS.values()]
