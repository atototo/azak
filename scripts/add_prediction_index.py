#!/usr/bin/env python3
"""
Add performance index to predictions table for market momentum query optimization.
"""
import os
import sys
from pathlib import Path

# Add project root to path
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

from sqlalchemy import create_engine, text
from backend.config import settings

def add_index():
    """Add idx_predictions_stock_sentiment index to predictions table."""

    # Create database URL
    db_url = (
        f"postgresql://{settings.POSTGRES_USER}:{settings.POSTGRES_PASSWORD}"
        f"@{settings.POSTGRES_HOST}:{settings.POSTGRES_PORT}/{settings.POSTGRES_DB}"
    )

    engine = create_engine(db_url)

    # SQL to create index (IF NOT EXISTS to be safe)
    create_index_sql = """
    CREATE INDEX IF NOT EXISTS idx_predictions_stock_sentiment
    ON predictions (stock_code, sentiment_direction);
    """

    print("🔧 Adding performance index to predictions table...")
    print(f"   Database: {settings.POSTGRES_HOST}/{settings.POSTGRES_DB}")

    try:
        with engine.connect() as conn:
            # Check if index already exists
            check_sql = """
            SELECT indexname FROM pg_indexes
            WHERE tablename = 'predictions'
            AND indexname = 'idx_predictions_stock_sentiment';
            """
            result = conn.execute(text(check_sql))
            existing = result.fetchone()

            if existing:
                print("   ✓ Index already exists, skipping...")
                return

            # Create the index
            conn.execute(text(create_index_sql))
            conn.commit()

            print("   ✅ Index created successfully!")
            print("   📊 Index: idx_predictions_stock_sentiment (stock_code, sentiment_direction)")

    except Exception as e:
        print(f"   ❌ Error creating index: {e}")
        sys.exit(1)
    finally:
        engine.dispose()

if __name__ == "__main__":
    add_index()
