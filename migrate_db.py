import os
from typing import Optional

def test_connection():
    from dotenv import load_dotenv
    load_dotenv()
    
    # ensure we have psycopg2 imported to check if it's installed
    try:
        import psycopg2
    except ImportError:
        print("❌ Error: psycopg2-binary is not installed. Please run `pip install psycopg2-binary` first.")
        return
        
    try:
        from app.models.database import engine, Base
        from app.logger import get_logger
        
        # This will create all tables based on the models that have been imported
        # We need to make sure models are imported so SQLAlchemy knows about them.
        import app.models.student
        import app.models.topic
        import app.models.flashcard
        import app.memory.models
        
        print(f"Connecting to database at: {os.environ.get('DATABASE_URL')} ...")
        Base.metadata.create_all(bind=engine)
        print("✅ Success! Database connected and tables created/verified successfully.")
        
    except Exception as e:
        print(f"❌ Error connecting to database: {str(e)}")

if __name__ == "__main__":
    test_connection()
