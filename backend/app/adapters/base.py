from abc import ABC, abstractmethod
from typing import Dict, Any, List


class BrandAdapter(ABC):
    """Base adapter for authorised international restaurant brand integrations."""

    brand_key: str
    brand_name: str

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True only when an official/authorised API key is configured."""

    @abstractmethod
    def get_integration_status(self) -> Dict[str, Any]:
        """Return honest status metadata without pretending an API is connected."""

    @abstractmethod
    def sync_menu(self, restaurant_id: str) -> Dict[str, Any]:
        """Normalise authorised API data or report unavailable integration gracefully."""
