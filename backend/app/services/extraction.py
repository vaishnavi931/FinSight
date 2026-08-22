import fitz # PyMuPDF
import os
import mimetypes
import subprocess
import re

def preprocess_image_for_ocr(img_path: str) -> str:
    """
    Applies high-resolution image preprocessing (deskewing, denoising, contrast enhancement)
    and saves it to a temp preprocessed image path to run OCR on.
    """
    try:
        import cv2
        import numpy as np
        
        img = cv2.imread(img_path)
        if img is None:
            return img_path
            
        # Convert to grayscale
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        
        # 1. Contrast enhancement using CLAHE (helps read text in shadowed areas)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
        gray = clahe.apply(gray)
        
        # 2. Denoising
        gray = cv2.fastNlMeansDenoising(gray, h=3, templateWindowSize=7, searchWindowSize=21)
        
        # 3. Deskewing (estimate skew and rotate back)
        coords = np.column_stack(np.where(gray < 127))
        if len(coords) > 0:
            angle = cv2.minAreaRect(coords)[-1]
            if angle < -45:
                angle = -(90 + angle)
            else:
                angle = -angle
                
            if 0.5 < abs(angle) < 15:
                (h, w) = gray.shape[:2]
                center = (w // 2, h // 2)
                M = cv2.getRotationMatrix2D(center, angle, 1.0)
                gray = cv2.warpAffine(gray, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
                
        prep_path = f"{img_path}_preprocessed.png"
        cv2.imwrite(prep_path, gray)
        return prep_path
    except Exception as e:
        print(f"Image preprocessing failed, using raw image: {e}")
        return img_path

def perform_windows_ocr(file_path: str) -> str:
    """
    OCR strategy utilizing the native Windows 10/11 WinRT OCR engine via PowerShell.
    Preprocesses the image first for maximum OCR accuracy.
    """
    if not os.path.exists(file_path):
        return ""
        
    # Preprocess image
    prep_path = preprocess_image_for_ocr(file_path)
    escaped_path = os.path.abspath(prep_path).replace("\\", "\\\\")
    
    ps_script = f"""
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
[void][Windows.Storage.Streams.RandomAccessStream, Windows.Storage, ContentType = WindowsRuntime]
[void][Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]

# Find the generic AsTask extension method
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {{ 
    $_.Name -eq 'AsTask' -and 
    $_.GetParameters().Count -eq 1 -and 
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' 
}})[0]

function Await-AsyncOperation($operation, $resultType) {{
    $asTask = $asTaskGeneric.MakeGenericMethod($resultType)
    $netTask = $asTask.Invoke($null, @($operation))
    $netTask.Wait(-1) | Out-Null
    return $netTask.Result
}}

$imagePath = "{escaped_path}"
$file = Get-Item $imagePath
$stream = $file.OpenRead()
$randomAccessStream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($stream)

# Get BitmapDecoder from stream async
$decoderOp = [Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($randomAccessStream)
$decoder = Await-AsyncOperation $decoderOp ([Windows.Graphics.Imaging.BitmapDecoder])

# Get SoftwareBitmap from decoder async
$bitmapOp = $decoder.GetSoftwareBitmapAsync()
$softwareBitmap = Await-AsyncOperation $bitmapOp ([Windows.Graphics.Imaging.SoftwareBitmap])

# Get OcrEngine
$ocrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($null -eq $ocrEngine) {{
    Write-Error "OCR engine could not be initialized."
    exit 1
}}

# Recognize text async
$ocrOp = $ocrEngine.RecognizeAsync($softwareBitmap)
$ocrResult = Await-AsyncOperation $ocrOp ([Windows.Media.Ocr.OcrResult])

$stream.Close()

# Extract all words with coordinates
$words = @()
foreach ($line in $ocrResult.Lines) {{
    foreach ($word in $line.Words) {{
        $words += [PSCustomObject]@{{
            Text = $word.Text
            X = $word.BoundingRect.X
            Y = $word.BoundingRect.Y
            Height = $word.BoundingRect.Height
        }}
    }}
}}

if ($words.Count -eq 0) {{
    exit 0
}}

# Group words into horizontal lines (row-based layout reconstruction)
$lines = @()
$sortedWords = $words | Sort-Object Y, X

foreach ($w in $sortedWords) {{
    $matchedLine = $false
    for ($i = 0; $i -lt $lines.Count; $i++) {{
        $lineWords = $lines[$i]
        $sumY = 0
        foreach ($lw in $lineWords) {{ $sumY += $lw.Y }}
        $avgY = $sumY / $lineWords.Count
        
        if ([Math]::Abs($w.Y - $avgY) -lt ($w.Height * 0.6)) {{
            $lines[$i] += $w
            $matchedLine = $true
            break
        }}
    }}
    if (-not $matchedLine) {{
        $lines += ,@($w)
    }}
}}

$outputLines = @()
foreach ($line in $lines) {{
    $sortedLine = $line | Sort-Object X
    $lineText = ($sortedLine | ForEach-Object {{ $_.Text }}) -join " "
    
    $sumY = 0
    foreach ($lw in $sortedLine) {{ $sumY += $lw.Y }}
    $avgY = $sumY / $sortedLine.Count
    
    $outputLines += [PSCustomObject]@{{
        Text = $lineText
        Y = $avgY
    }}
}}

$outputLines | Sort-Object Y | ForEach-Object {{ $_.Text }}
"""
    text = ""
    try:
        startupinfo = None
        if os.name == 'nt':
            startupinfo = subprocess.STARTUPINFO()
            startupinfo.dwFlags |= subprocess.STARTF_USESHOWWINDOW
            
        result = subprocess.run(
            ["powershell", "-NoProfile", "-NonInteractive", "-Command", ps_script],
            capture_output=True,
            text=True,
            encoding='utf-8',
            errors='replace',
            startupinfo=startupinfo,
            timeout=30
        )
        if result.returncode == 0:
            text = result.stdout.strip()
            if text:
                print(f"Windows OCR Executed successfully. Extracted {len(text)} characters.")
        else:
            print(f"Windows OCR failed with exit code {result.returncode}. Stderr: {result.stderr}")
    except Exception as e:
        print(f"Error executing Windows OCR: {e}")
    finally:
        # Clean up preprocessed file
        if prep_path != file_path and os.path.exists(prep_path):
            try:
                os.remove(prep_path)
            except Exception:
                pass
                
    return text

def perform_ocr(file_path: str) -> str:
    """
    Fallback OCR strategy using Windows Native OCR or OpenCV and pytesseract for images.
    """
    if os.name == 'nt':
        try:
            text = perform_windows_ocr(file_path)
            if text:
                return text
        except Exception as e:
            print(f"Windows Native OCR failed, falling back to pytesseract: {e}")

    text = ""
    try:
        import cv2
        import pytesseract
        import numpy as np
        
        mime_type, _ = mimetypes.guess_type(file_path)
        if mime_type and mime_type.startswith('image/'):
            # Preprocess first
            prep_path = preprocess_image_for_ocr(file_path)
            img = cv2.imread(prep_path)
            if img is not None:
                gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
                text_standard = pytesseract.image_to_string(gray)
                text_sparse = pytesseract.image_to_string(gray, config='--psm 11')
                text = text_standard + "\n\n---SPARSE_OCR---\n\n" + text_sparse
                print(f"OCR Executed: YES | Characters extracted: {len(text)}")
            else:
                from PIL import Image
                img = Image.open(file_path)
                text = pytesseract.image_to_string(img)
                
            # Clean up prep path
            if prep_path != file_path and os.path.exists(prep_path):
                os.remove(prep_path)
                
    except Exception as e:
        print(f"OCR Error on {file_path}: {e}")
            
    return text

def extract_text_from_pdf(file_path: str) -> str:
    """
    Extracts text from a document.
    Uses PyMuPDF direct extraction for text PDFs, and renders to high-res image before OCR for scanned PDFs.
    """
    text = ""
    mime_type, _ = mimetypes.guess_type(file_path)
    
    if mime_type == 'application/pdf':
        try:
            with fitz.open(file_path) as doc:
                # 1. Try direct text extraction
                for page in doc:
                    text += f"\n--- PAGE {page.number + 1} ---\n"
                    text += page.get_text()
                    
            # Check if extracted text is empty or mostly blank (scanned PDF)
            clean_text = re.sub(r'--- PAGE \d+ ---', '', text).strip()
            if len(clean_text) < 100:
                print(f"Scanned PDF detected ({len(clean_text)} chars). Rendering high-resolution page images for OCR...")
                text = ""
                with fitz.open(file_path) as doc:
                    for page in doc:
                        # Render to high-resolution (DPI=150)
                        pix = page.get_pixmap(dpi=150)
                        temp_img_path = f"{file_path}_page_{page.number + 1}.png"
                        pix.save(temp_img_path)
                        try:
                            page_ocr_text = perform_ocr(temp_img_path)
                            text += f"\n--- PAGE {page.number + 1} ---\n"
                            text += page_ocr_text
                        finally:
                            if os.path.exists(temp_img_path):
                                os.remove(temp_img_path)
                                
        except Exception as e:
            print(f"Error extracting text from PDF {file_path}: {e}")
            
    elif mime_type and mime_type.startswith('image/'):
        text = perform_ocr(file_path)
        
    return text.strip()
