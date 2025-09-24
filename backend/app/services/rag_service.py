import chromadb
from chromadb.config import Settings
from chromadb.api.types import Documents, EmbeddingFunction, Embeddings
from langchain.text_splitter import RecursiveCharacterTextSplitter
from typing import List, Dict, Optional
import logging
import hashlib
import numpy as np
from app.config import settings as app_settings

logger = logging.getLogger(__name__)

class LocalEmbeddingFunction(EmbeddingFunction):
    """Local embedding function using sentence-transformers"""
    def __init__(self):
        try:
            from sentence_transformers import SentenceTransformer
            # Use a small, fast model that works offline
            self.model = SentenceTransformer('all-MiniLM-L6-v2')
            logger.info("Initialized local embedding model: all-MiniLM-L6-v2")
        except ImportError:
            logger.warning("sentence-transformers not installed, using fallback embeddings")
            self.model = None

    def __call__(self, input: Documents) -> Embeddings:
        """Generate embeddings for documents"""
        if self.model is None:
            # Fallback: return random embeddings if model not available
            return [[float(np.random.random()) for _ in range(384)] for _ in input]

        try:
            # Generate embeddings using sentence-transformers
            embeddings = self.model.encode(input, convert_to_tensor=False).tolist()
            return embeddings
        except Exception as e:
            logger.error(f"Error generating embeddings: {e}")
            # Return random embeddings as fallback
            return [[float(np.random.random()) for _ in range(384)] for _ in input]

class RAGService:
    def __init__(self):
        # Initialize ChromaDB client with persistent storage
        self.client = chromadb.PersistentClient(
            path="./chroma_db",
            settings=Settings(
                anonymized_telemetry=False,
                allow_reset=True
            )
        )

        # Initialize local embedding function
        self.embedding_function = LocalEmbeddingFunction()

        # Text splitter for chunking documents
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            separators=["\n\n", "\n", ".", "!", "?", ";", ":", " ", ""]
        )

    def get_or_create_collection(self, notebook_id: str):
        """Get or create a ChromaDB collection for a notebook"""
        collection_name = f"notebook_{notebook_id.replace('-', '_')}"
        try:
            collection = self.client.get_collection(
                name=collection_name,
                embedding_function=self.embedding_function
            )
            logger.info(f"Retrieved existing collection: {collection_name}")
        except:
            collection = self.client.create_collection(
                name=collection_name,
                embedding_function=self.embedding_function,
                metadata={"notebook_id": notebook_id}
            )
            logger.info(f"Created new collection: {collection_name}")
        return collection

    def add_document(self, notebook_id: str, document_id: str, document_name: str, content: str):
        """Add a document to the notebook's collection"""
        try:
            collection = self.get_or_create_collection(notebook_id)

            # Split the document into chunks
            chunks = self.text_splitter.split_text(content)

            if not chunks:
                logger.warning(f"No chunks created for document {document_name}")
                return

            # Prepare data for ChromaDB
            ids = []
            documents = []
            metadatas = []

            for i, chunk in enumerate(chunks):
                # Create unique ID for each chunk
                chunk_id = hashlib.md5(f"{document_id}_{i}_{chunk[:50]}".encode()).hexdigest()
                ids.append(chunk_id)
                documents.append(chunk)
                metadatas.append({
                    "document_id": document_id,
                    "document_name": document_name,
                    "chunk_index": i,
                    "total_chunks": len(chunks)
                })

            # Add to ChromaDB
            collection.add(
                ids=ids,
                documents=documents,
                metadatas=metadatas
            )

            logger.info(f"Added {len(chunks)} chunks from document {document_name} to notebook {notebook_id}")

        except Exception as e:
            logger.error(f"Error adding document to RAG: {e}")
            raise

    def remove_document(self, notebook_id: str, document_id: str):
        """Remove all chunks of a document from the collection"""
        try:
            collection = self.get_or_create_collection(notebook_id)

            # Get all chunk IDs for this document
            results = collection.get(
                where={"document_id": document_id}
            )

            if results['ids']:
                collection.delete(ids=results['ids'])
                logger.info(f"Removed {len(results['ids'])} chunks for document {document_id}")

        except Exception as e:
            logger.error(f"Error removing document from RAG: {e}")

    def search_relevant_chunks(
        self,
        notebook_id: str,
        query: str,
        n_results: int = 5,
        document_filter: Optional[str] = None
    ) -> List[Dict]:
        """Search for relevant chunks in the notebook's collection"""
        try:
            collection = self.get_or_create_collection(notebook_id)

            # Check if collection has any documents
            count = collection.count()
            if count == 0:
                logger.info(f"Collection for notebook {notebook_id} is empty")
                return []

            # Build where clause for filtering
            where = {}
            if document_filter:
                where["document_id"] = document_filter

            # Search with ChromaDB
            results = collection.query(
                query_texts=[query],
                n_results=min(n_results, count),  # Don't request more than available
                where=where if where else None
            )

            if not results['documents'] or not results['documents'][0]:
                return []

            # Format results
            formatted_results = []
            for i, doc in enumerate(results['documents'][0]):
                formatted_results.append({
                    "content": doc,
                    "metadata": results['metadatas'][0][i] if results['metadatas'] else {},
                    "distance": results['distances'][0][i] if results['distances'] else None
                })

            logger.info(f"Found {len(formatted_results)} relevant chunks for query")
            return formatted_results

        except Exception as e:
            logger.error(f"Error searching documents: {e}")
            return []

    def get_context_for_query(self, notebook_id: str, query: str, max_tokens: int = 3000) -> str:
        """Get relevant context for a query, limited by token count"""
        chunks = self.search_relevant_chunks(notebook_id, query, n_results=10)

        if not chunks:
            logger.info("No relevant chunks found for query")
            return ""

        # Combine chunks into context
        context_parts = []
        current_length = 0

        for chunk in chunks:
            chunk_text = chunk['content']
            chunk_length = len(chunk_text)

            # Simple token estimation (roughly 1 token per 4 characters)
            estimated_tokens = chunk_length // 4

            if current_length + estimated_tokens > max_tokens:
                break

            # Add source information
            doc_name = chunk['metadata'].get('document_name', 'Unknown')
            context_parts.append(f"[From {doc_name}]:\n{chunk_text}")
            current_length += estimated_tokens

        context = "\n\n---\n\n".join(context_parts)
        logger.info(f"Generated context with {len(context_parts)} chunks, ~{current_length} tokens")
        return context

    def clear_notebook_collection(self, notebook_id: str):
        """Clear all data from a notebook's collection"""
        try:
            collection_name = f"notebook_{notebook_id.replace('-', '_')}"
            self.client.delete_collection(name=collection_name)
            logger.info(f"Cleared collection for notebook {notebook_id}")
        except Exception as e:
            logger.warning(f"Could not clear collection: {e}")

# Singleton instance
rag_service = RAGService()