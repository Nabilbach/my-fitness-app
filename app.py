
from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import io

app = Flask(__name__)
CORS(app)

@app.route('/upload-excel', methods=['POST'])
def upload_excel():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
        
    if file and file.filename.endswith(('.xls', '.xlsx')):
        try:
            # Read the file in memory
            file_content = file.read()
            df = pd.read_excel(io.BytesIO(file_content))
            
            required_columns = ['ر.ت', 'الرمز', 'النسب', 'الإسم', 'النوع', 'تاريخ الإزدياد']
            missing_columns = [col for col in required_columns if col not in df.columns]
            
            if missing_columns:
                return jsonify({'error': f'Missing columns: {", ".join(missing_columns)}'}), 400
            else:
                return jsonify({'message': 'File uploaded and validated successfully'}), 200
        except Exception as e:
            return jsonify({'error': f'Error processing file: {str(e)}'}), 500
            
    return jsonify({'error': 'Invalid file type'}), 400

if __name__ == '__main__':
    app.run(debug=True)
