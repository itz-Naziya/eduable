import logging
import sys
logging.basicConfig(level=logging.INFO)

# Test if sentence-transformers is working
try:
    from sentence_transformers import SentenceTransformer
    print("OK: sentence-transformers imported successfully")

    print("Loading model all-MiniLM-L6-v2...")
    model = SentenceTransformer('all-MiniLM-L6-v2')
    print("OK: Model loaded successfully")

    # Test embedding
    test_text = ["This is a test sentence"]
    embeddings = model.encode(test_text)
    print(f"OK: Embedding generated with shape: {embeddings.shape}")
    print(f"   Embedding dimension: {embeddings.shape[1]}")

except Exception as e:
    print(f"ERROR: {e}")
    import traceback
    traceback.print_exc()

# Test ChromaDB
try:
    import chromadb
    print("\nOK: ChromaDB imported successfully")

    # Add parent dir to path
    import os
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

    from app.services.rag_service import rag_service
    print("OK: RAG service initialized")

    # Test creating a collection
    test_notebook_id = "test_notebook_123"
    collection = rag_service.get_or_create_collection(test_notebook_id)
    print(f"OK: Collection created/retrieved: {collection.name}")

    # Test adding a document
    rag_service.add_document(
        notebook_id=test_notebook_id,
        document_id="test_doc_1",
        document_name="test.pdf",
        content="This is a test document about machine learning and artificial intelligence."
    )
    print("OK: Document added to RAG")

    # Test searching
    results = rag_service.search_relevant_chunks(
        notebook_id=test_notebook_id,
        query="What is machine learning?"
    )
    print(f"OK: Search returned {len(results)} results")

    # Clean up
    rag_service.clear_notebook_collection(test_notebook_id)
    print("OK: Test collection cleaned up")

except Exception as e:
    print(f"ERROR: {e}")
    import traceback
    traceback.print_exc()