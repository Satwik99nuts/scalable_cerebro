import urllib.parse

def test():
    try:
        import psycopg2
    except ImportError:
        print("psycopg2 not installed!")
        return

    password = "YgWQ6Q+FVw9+La$"

    # Try connection using kwargs (no encoding needed)
    try:
        print("Testing kwargs connection to port 5432 (Pooler direct)...")
        conn = psycopg2.connect(
            host="aws-0-ap-southeast-1.pooler.supabase.com",
            port=5432,
            user="postgres.tzcevcfhygojpfphvjft",
            password=password,
            dbname="postgres",
            connect_timeout=10
        )
        print("✅ SUCCESS with port 5432 (kwargs)!")
        conn.close()
        return
    except Exception as e:
        print(f"❌ Failed kwargs 5432: {e}")

    # Try port 6543
    try:
        print("\nTesting kwargs connection to port 6543 (Pooler session)...")
        conn = psycopg2.connect(
            host="aws-0-ap-southeast-1.pooler.supabase.com",
            port=6543,
            user="postgres.tzcevcfhygojpfphvjft",
            password=password,
            dbname="postgres",
            connect_timeout=10
        )
        print("✅ SUCCESS with port 6543 (kwargs)!")
        conn.close()
        return
    except Exception as e:
        print(f"❌ Failed kwargs 6543: {e}")
        
    # Try direct IPv6
    try:
        print("\nTesting kwargs connection to port 5432 (IPv6 Direct db. domain)...")
        conn = psycopg2.connect(
            host="db.tzcevcfhygojpfphvjft.supabase.co",
            port=5432,
            user="postgres",
            password=password,
            dbname="postgres",
            connect_timeout=10
        )
        print("✅ SUCCESS with IPv6 Direct!")
        conn.close()
        return
    except Exception as e:
        print(f"❌ Failed IPv6 Direct: {e}")

if __name__ == "__main__":
    test()
