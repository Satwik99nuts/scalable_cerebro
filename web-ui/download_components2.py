import requests
import json
import traceback

urls = {
    "AgentPlan": "https://21st.dev/community/components/isaiahbjork/agent-plan/default",
    "InfiniteGrid": "https://21st.dev/community/components/shadway/the-infinite-grid/default",
    "TextScramble": "https://21st.dev/community/components/jatin-yadav05/text-scramble/default",
    "SpotlightCard": "https://21st.dev/community/components/easemize/spotlight-card/default",
    "AnimatedShaderHero": "https://21st.dev/community/components/ravikatiyar/animated-shader-hero/default"
}

for name, url in urls.items():
    print(f"Fetching {name}...")
    try:
        html = requests.get(url).text
        found_code = None
        
        # Method 1: finding in self.__next_f.push
        for chunk in html.split('self.__next_f.push'):
            if 'import' in chunk:
                start = chunk.find('[')
                # Find the corresponding closing bracket by counting
                count = 0
                end = -1
                for i in range(start, len(chunk)):
                    if chunk[i] == '[': count += 1
                    elif chunk[i] == ']':
                        count -= 1
                        if count == 0:
                            end = i
                            break
                if start != -1 and end != -1:
                    json_str = chunk[start:end+1]
                    try:
                        data = json.loads(json_str)
                        for item in data:
                            if isinstance(item, str) and ('import React' in item or 'export default' in item) and 'lucide-react' in item or 'framer-motion' in item or 'className' in item:
                                if len(item) > 200: # component code is usually long
                                    if found_code is None or len(item) > len(found_code):
                                         found_code = item
                    except:
                        pass
        
        if found_code:
            with open(f"C:/Users/satwi/Downloads/CereBro/CereBro/web-ui/{name}.tsx", "w", encoding="utf-8") as f:
                # Next.js escapes the string, but json.loads already unescapes the JSON string level.
                # However, sometimes Next.js strings contain double-escaped newlines.
                f.write(found_code.replace('\\n', '\n').replace('\\"', '"'))
            print(f"-> Saved {name}")
        else:
            print(f"-> Could not extract code for {name}")
    except Exception as e:
        print(f"-> Error on {name}: {e}")
        traceback.print_exc()

print("Done")
