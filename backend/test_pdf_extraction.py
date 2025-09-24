import sys
import os

def test_pdf_extraction(pdf_path):
    """Test PDF text extraction with both methods"""

    # Read the PDF file
    with open(pdf_path, 'rb') as f:
        file_content = f.read()

    print(f"Testing PDF: {os.path.basename(pdf_path)}")
    print(f"File size: {len(file_content)} bytes")
    print("-" * 50)

    # Try PyMuPDF
    print("\n1. Testing PyMuPDF:")
    try:
        import fitz  # PyMuPDF
        pdf_document = fitz.open(pdf_path)
        total_text = ""

        print(f"   Pages: {pdf_document.page_count}")

        for page_num in range(pdf_document.page_count):
            page = pdf_document[page_num]
            page_text = page.get_text()
            total_text += page_text
            print(f"   Page {page_num + 1}: {len(page_text)} characters")

        pdf_document.close()

        print(f"   TOTAL: {len(total_text)} characters extracted")
        if total_text.strip():
            print(f"   First 200 chars: {total_text[:200]}")
    except Exception as e:
        print(f"   ERROR: {e}")

    # Try PyPDF2
    print("\n2. Testing PyPDF2:")
    try:
        import io
        from PyPDF2 import PdfReader
        pdf_file = io.BytesIO(file_content)
        reader = PdfReader(pdf_file)
        total_text = ""

        print(f"   Pages: {len(reader.pages)}")

        for i, page in enumerate(reader.pages):
            page_text = page.extract_text()
            total_text += page_text
            print(f"   Page {i + 1}: {len(page_text) if page_text else 0} characters")

        print(f"   TOTAL: {len(total_text)} characters extracted")
        if total_text.strip():
            print(f"   First 200 chars: {total_text[:200]}")
    except Exception as e:
        print(f"   ERROR: {e}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python test_pdf_extraction.py <path_to_pdf>")
        print("Example: python test_pdf_extraction.py test.pdf")
    else:
        test_pdf_extraction(sys.argv[1])