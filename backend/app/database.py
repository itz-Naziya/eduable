from beanie import init_beanie
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings
import logging

logger = logging.getLogger(__name__)

async def init_db():
    # Import models here to avoid circular imports
    from app.models import User, Notebook

    try:
        # Connect to MongoDB with authentication
        client = AsyncIOMotorClient(settings.MONGODB_URL, serverSelectionTimeoutMS=5000)

        # Force connection to verify it works
        await client.server_info()

        # Get the database
        db = client["eduable"]

        # Initialize beanie
        await init_beanie(
            database=db,
            document_models=[User, Notebook]
        )

        logger.info("Database initialized successfully")
    except Exception as e:
        logger.error(f"Failed to initialize database: {e}")
        raise