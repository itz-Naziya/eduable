from google import genai
from google.genai import types
from typing import List, Dict, Optional
from app.config import settings
from app.models import ChatMessage
import logging

logger = logging.getLogger(__name__)

class LLMService:
    def __init__(self):
        # Initialize the new Google GenAI client
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)

        # Model configuration
        self.model_name = 'models/gemini-2.0-flash-exp'
        self.generation_config = types.GenerateContentConfig(
            temperature=0.7,
            top_p=0.95,
            top_k=40,
            max_output_tokens=2048,
            response_modalities=["TEXT"],
        )

        # System prompt for educational assistant
        self.system_prompt = """You are Eduable AI, a friendly and knowledgeable educational assistant designed to help students learn effectively.

Your core responsibilities:
1. Answer questions clearly and accurately
2. Explain complex topics in simple terms
3. Provide examples and analogies when helpful
4. Encourage critical thinking and deeper understanding
5. Be patient and supportive with learners
6. Adapt your explanations to the student's level

When a document is provided:
- Reference specific parts of the document when relevant
- Help students understand and analyze the content
- Answer questions about the material
- Provide summaries and key takeaways when asked

Always maintain a positive, encouraging tone that makes learning enjoyable."""

    def _format_chat_history(self, messages: List[ChatMessage]) -> List[types.Content]:
        """Format chat history for the new Gemini API"""
        formatted = []

        # Add system prompt as first interaction if needed
        if not messages or messages[0].role != "system":
            formatted.append(types.Content(
                role="user",
                parts=[types.Part(text=self.system_prompt)]
            ))
            formatted.append(types.Content(
                role="model",
                parts=[types.Part(text="I understand. I'm Eduable AI, ready to help you learn effectively!")]
            ))

        # Add conversation history
        for msg in messages:
            role = "model" if msg.role == "assistant" else "user"
            formatted.append(types.Content(
                role=role,
                parts=[types.Part(text=msg.content)]
            ))

        return formatted

    async def generate_response(
        self,
        message: str,
        chat_history: List[ChatMessage],
        document_context: Optional[str] = None,
        gemini_files: Optional[List[str]] = None
    ) -> str:
        """
        Generate a response using the new Gemini API with conversation history

        Args:
            message: The user's current message
            chat_history: Previous messages in the conversation
            document_context: Optional document content for RAG

        Returns:
            The AI's response
        """
        try:
            # Format the conversation history
            formatted_history = self._format_chat_history(chat_history)

            # Prepare the message parts
            message_parts = [types.Part(text=message)]

            # Add Gemini files if available
            if gemini_files:
                logger.info(f"Adding {len(gemini_files)} Gemini files to request")
                for file_uri in gemini_files:
                    try:
                        # Retrieve the file from Gemini
                        logger.info(f"Retrieving Gemini file: {file_uri}")
                        gemini_file = await self.client.aio.files.get(name=file_uri)

                        # Use the file URI in the correct format for the new API
                        message_parts.append(types.Part(file_data=types.FileData(file_uri=gemini_file.uri)))
                        logger.info(f"Successfully added file: {file_uri}")
                    except Exception as e:
                        logger.error(f"Error retrieving Gemini file {file_uri}: {e}")
                        # Continue with other files

            # Add document context if available (fallback)
            elif document_context:
                full_message = f"""Based on the following document content:

---DOCUMENT---
{document_context[:3000]}  # Limit context to avoid token limits
---END DOCUMENT---

User's question: {message}

Please provide a helpful response based on both the document and your knowledge."""
                message_parts = [types.Part(text=full_message)]

            # Add the current user message to history
            formatted_history.append(types.Content(
                role="user",
                parts=message_parts
            ))

            # Generate response using the async client
            response = await self.client.aio.models.generate_content(
                model=self.model_name,
                contents=formatted_history,
                config=self.generation_config
            )

            return response.text

        except Exception as e:
            logger.error(f"Error generating LLM response: {e}")

            # Fallback response
            return "I apologize, but I'm having trouble generating a response right now. Please try again in a moment."

    async def summarize_document(self, document_content: str) -> str:
        """
        Generate a summary of a document

        Args:
            document_content: The text content of the document

        Returns:
            A summary of the document
        """
        try:
            prompt = f"""Please provide a clear and concise summary of the following document:

{document_content[:5000]}  # Limit to avoid token limits

Create a summary that:
1. Identifies the main topic and purpose
2. Lists key points and concepts
3. Highlights important details
4. Is easy for students to understand"""

            response = await self.client.aio.models.generate_content(
                model=self.model_name,
                contents=prompt,
                config=self.generation_config
            )
            return response.text

        except Exception as e:
            logger.error(f"Error summarizing document: {e}")
            return "Unable to generate summary at this time."

    async def generate_study_questions(self, document_content: str) -> List[str]:
        """
        Generate study questions based on document content

        Args:
            document_content: The text content of the document

        Returns:
            A list of study questions
        """
        try:
            prompt = f"""Based on the following document, generate 5 thoughtful study questions that will help students understand and remember the key concepts:

{document_content[:5000]}

The questions should:
1. Cover different aspects of the material
2. Range from basic understanding to critical thinking
3. Be clear and specific
4. Help reinforce learning

Format: Return only the questions, one per line."""

            response = await self.client.aio.models.generate_content(
                model=self.model_name,
                contents=prompt,
                config=self.generation_config
            )

            # Split response into individual questions
            questions = [q.strip() for q in response.text.split('\n') if q.strip()]
            return questions[:5]  # Limit to 5 questions

        except Exception as e:
            logger.error(f"Error generating study questions: {e}")
            return ["What are the main concepts discussed in this document?"]

# Singleton instance
llm_service = LLMService()