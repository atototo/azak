
import sys
from pathlib import Path
from datetime import datetime, timedelta
import logging

# Add project root to path
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

from backend.db.session import SessionLocal
from backend.db.models.stock_analysis import StockAnalysisSummary
from backend.db.models.model import Model

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def debug_chart_data(stock_code="000660"):
    db = SessionLocal()
    try:
        logger.info(f"🔍 Checking StockAnalysisSummary for {stock_code}...")

        # Get all models
        models = db.query(Model).all()
        model_map = {m.id: m.name for m in models}

        # Query summaries
        summaries = db.query(StockAnalysisSummary).filter(
            StockAnalysisSummary.stock_code == stock_code
        ).order_by(StockAnalysisSummary.last_updated.desc()).limit(20).all()

        if not summaries:
            logger.warning(f"⚠️ No summaries found for {stock_code}")
            return

        logger.info(f"✅ Found {len(summaries)} summaries. Checking target prices...")
        
        for s in summaries:
            model_name = model_map.get(s.model_id, f"Unknown({s.model_id})")
            logger.info(f"ID: {s.id}, Model: {model_name}, Updated: {s.last_updated}")
            logger.info(f"  - Short Term: {s.short_term_target_price}")
            logger.info(f"  - Medium Term: {s.medium_term_target_price}")
            logger.info(f"  - Long Term: {s.long_term_target_price}")
            logger.info(f"  - Base Price: {s.base_price}")
            
            # Check if this is the 8:30 AM report
            if s.last_updated.hour == 8 and s.last_updated.minute >= 0 and s.last_updated.minute <= 59:
                 logger.info("  🎯 This looks like the morning report!")

            if s.short_term_target_price is None and s.medium_term_target_price is None:
                 logger.warning("  ⚠️ Target prices are missing!")

    except Exception as e:
        logger.error(f"❌ Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    debug_chart_data()
