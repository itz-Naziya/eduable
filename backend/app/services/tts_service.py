import httpx
import base64
import logging
from typing import Optional, List
from app.config import settings

logger = logging.getLogger(__name__)

class TTSService:
    def __init__(self):
        self.api_key = settings.SARVAM_API_KEY if hasattr(settings, 'SARVAM_API_KEY') else None
        self.base_url = "https://api.sarvam.ai"

    def _chunk_text(self, text: str, max_length: int = 500) -> List[str]:
        """
        Split text into chunks of maximum length, trying to break at sentence boundaries

        Args:
            text: Text to chunk
            max_length: Maximum length per chunk (Sarvam limit is 500)

        Returns:
            List of text chunks
        """
        if len(text) <= max_length:
            return [text]

        chunks = []
        remaining = text

        while remaining:
            if len(remaining) <= max_length:
                chunks.append(remaining)
                break

            # Find the best break point within the limit
            chunk = remaining[:max_length]

            # Try to break at sentence end
            last_period = chunk.rfind('.')
            last_exclamation = chunk.rfind('!')
            last_question = chunk.rfind('?')
            sentence_end = max(last_period, last_exclamation, last_question)

            if sentence_end > max_length * 0.7:  # Only use if it's not too short
                break_point = sentence_end + 1
            else:
                # Try to break at word boundary
                last_space = chunk.rfind(' ')
                if last_space > max_length * 0.7:
                    break_point = last_space
                else:
                    # Force break at character limit
                    break_point = max_length

            chunks.append(remaining[:break_point].strip())
            remaining = remaining[break_point:].strip()

        return chunks

    async def text_to_speech(
        self,
        text: str,
        language: str = "en-IN",
        voice: str = "abhilash",  # Default male voice
        speed: float = 1.0
    ) -> Optional[bytes]:
        """
        Convert text to speech using Sarvam AI API with chunking for long texts

        Args:
            text: Text to convert to speech
            language: Language code (en-IN for English, hi-IN for Hindi, etc.)
            voice: Voice ID from Sarvam
            speed: Speech speed multiplier

        Returns:
            Audio data as bytes (MP3 format)
        """
        if not self.api_key:
            logger.error("Sarvam API key not configured")
            return None

        # Chunk text into 500-character segments
        chunks = self._chunk_text(text, 500)
        logger.info(f"Processing {len(chunks)} text chunks for TTS")

        all_audio_data = []

        try:
            async with httpx.AsyncClient() as client:
                for i, chunk in enumerate(chunks):
                    logger.info(f"Processing chunk {i+1}/{len(chunks)}: {len(chunk)} characters")

                    response = await client.post(
                        f"{self.base_url}/text-to-speech",
                        headers={
                            "api-subscription-key": self.api_key,
                            "Content-Type": "application/json"
                        },
                        json={
                            "text": chunk,
                            "target_language_code": language,
                            "speaker": voice,
                            "pitch": 0,
                            "pace": speed,
                            "loudness": 1,
                            "speech_sample_rate": 22050,
                            "enable_preprocessing": True,
                            "model": "bulbul:v2"
                        },
                        timeout=30.0
                    )

                    if response.status_code == 200:
                        data = response.json()
                        # Sarvam returns base64 encoded audio in 'audios' field
                        if "audios" in data and len(data["audios"]) > 0:
                            audio_data = base64.b64decode(data["audios"][0])
                            all_audio_data.append(audio_data)
                        elif "audio" in data:
                            audio_data = base64.b64decode(data["audio"])
                            all_audio_data.append(audio_data)
                        else:
                            logger.error(f"No audio data in response for chunk {i+1}: {data}")
                            continue
                    else:
                        logger.error(f"Sarvam API error for chunk {i+1}: {response.status_code} - {response.text}")
                        continue

                # Concatenate all audio data
                if all_audio_data:
                    combined_audio = b''.join(all_audio_data)
                    logger.info(f"Successfully combined {len(all_audio_data)} audio chunks")
                    return combined_audio
                else:
                    logger.error("No audio data received from any chunks")
                    return None

        except Exception as e:
            logger.error(f"Error calling Sarvam TTS API: {e}")
            return None

    def get_available_voices(self, language: str = "en-IN"):
        """Get available voices for a language"""
        voices = {
            "en-IN": [
                {"id": "abhilash", "name": "Abhilash", "gender": "male"},
                {"id": "karun", "name": "Karun", "gender": "male"},
                {"id": "hitesh", "name": "Hitesh", "gender": "male"},
                {"id": "anushka", "name": "Anushka", "gender": "female"},
                {"id": "manisha", "name": "Manisha", "gender": "female"},
                {"id": "vidya", "name": "Vidya", "gender": "female"},
                {"id": "arya", "name": "Arya", "gender": "female"}
            ]
        }
        return voices.get(language, voices["en-IN"])

# Singleton instance
tts_service = TTSService()