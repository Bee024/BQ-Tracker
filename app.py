import os
import time
import requests
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Simple in-memory cache
cache = {
    'data': None,
    'timestamp': 0
}
CACHE_DURATION = 300  # 5 minutes

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def clean_text(html_content):
    soup = BeautifulSoup(html_content, 'html.parser')
    text = soup.get_text(separator=' ')
    # Clean up whitespace
    text = " ".join(text.split())
    return text

def parse_entry_content(content_html):
    soup = BeautifulSoup(content_html, 'html.parser')
    updates = []
    
    current_type = None
    current_elements = []
    
    # We want to split by h3 tags
    for child in soup.contents:
        if child.name == 'h3':
            if current_type is not None:
                html_str = "".join(str(el) for el in current_elements).strip()
                updates.append({
                    'type': current_type,
                    'html': html_str,
                    'text': clean_text(html_str)
                })
                current_elements = []
            current_type = child.get_text(strip=True)
        elif child.name is not None or (isinstance(child, str) and child.strip()):
            current_elements.append(child)
            
    if current_type is not None or current_elements:
        html_str = "".join(str(el) for el in current_elements).strip()
        updates.append({
            'type': current_type or "Update",
            'html': html_str,
            'text': clean_text(html_str)
        })
        
    return updates

def fetch_release_notes():
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        xml_data = response.content
        
        root = ET.fromstring(xml_data)
        namespace = {'atom': 'http://www.w3.org/2005/Atom'}
        
        updates = []
        update_idx = 0
        
        for entry_elem in root.findall('atom:entry', namespace):
            date_str = entry_elem.find('atom:title', namespace).text
            updated_str = entry_elem.find('atom:updated', namespace).text
            
            link = "https://cloud.google.com/bigquery/docs/release-notes"
            for link_elem in entry_elem.findall('atom:link', namespace):
                if link_elem.attrib.get('rel') == 'alternate':
                    link = link_elem.attrib.get('href')
                    break
            
            content_elem = entry_elem.find('atom:content', namespace)
            content_html = content_elem.text if content_elem is not None else ""
            
            parsed_updates = parse_entry_content(content_html)
            for item in parsed_updates:
                updates.append({
                    'id': f"bq-update-{update_idx}",
                    'date': date_str,
                    'updated': updated_str,
                    'link': link,
                    'type': item['type'],
                    'html': item['html'],
                    'text': item['text']
                })
                update_idx += 1
                
        return updates
    except Exception as e:
        print(f"Error fetching/parsing release notes: {e}")
        return None

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    now = time.time()
    
    if force_refresh or cache['data'] is None or (now - cache['timestamp'] > CACHE_DURATION):
        data = fetch_release_notes()
        if data is not None:
            cache['data'] = data
            cache['timestamp'] = now
        else:
            if cache['data'] is not None:
                # Return cached data if fetch failed
                return jsonify({
                    'status': 'warning',
                    'message': 'Failed to fetch new data. Serving cached version.',
                    'data': cache['data']
                })
            else:
                return jsonify({
                    'status': 'error',
                    'message': 'Failed to fetch release notes'
                }), 500
                
    return jsonify({
        'status': 'success',
        'data': cache['data']
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
