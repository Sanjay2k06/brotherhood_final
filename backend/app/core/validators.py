import re
from typing import Any, Optional
from urllib.parse import urlparse


def sanitize_csv_cell(value: Any) -> str:
    """Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) on CSV export."""
    if value is None:
        return ""
    text = str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + text
    return text


def validate_safe_http_url(
    value: Optional[str], *, allow_data_image: bool = False
) -> Optional[str]:
    """Ensure URLs use http/https (or optional safe raster data:image/*) and never javascript:/data:text/html."""
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    # Strip ASCII control characters & whitespace before scheme checks to block obfuscated schemes
    normalized = re.sub(r"[\x00-\x20]+", "", cleaned).lower()

    if normalized.startswith(("javascript:", "vbscript:", "file:", "about:", "blob:", "//", "\\\\")):
        raise ValueError("Unsupported or unsafe URL scheme")

    if normalized.startswith("data:"):
        if allow_data_image and (
            normalized.startswith("data:image/jpeg;")
            or normalized.startswith("data:image/jpg;")
            or normalized.startswith("data:image/png;")
            or normalized.startswith("data:image/webp;")
            or normalized.startswith("data:image/gif;")
        ):
            return cleaned
        raise ValueError("Unsupported data URL content type")

    if cleaned.startswith("/") and not cleaned.startswith("//"):
        return cleaned

    parsed = urlparse(cleaned)
    if parsed.scheme.lower() not in {"http", "https"} or not parsed.netloc:
        raise ValueError("URL must be a valid http(s) URL")
    return cleaned
