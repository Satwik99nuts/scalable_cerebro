import re
with open('page.html', encoding='utf-8') as f:
    text = f.read()

# Try to find code elements, usually as escaped JSON strings
# "code":"..."
matches = re.findall(r'"code":"(.*?)"', text)
with open('output.txt', 'w', encoding='utf-8') as f:
    f.write('\n\n--- MATCH ---\n\n'.join(matches))

# Also Next JS properties might contain the code 
import json
try:
    for line in text.split('`'):
        pass
except: pass
