import requests
import re
import json

urls = {
    "AgentPlan": "https://21st.dev/community/components/isaiahbjork/agent-plan/default",
    "InfiniteGrid": "https://21st.dev/community/components/shadway/the-infinite-grid/default",
    "TextScramble": "https://21st.dev/community/components/jatin-yadav05/text-scramble/default",
    "SpotlightCard": "https://21st.dev/community/components/easemize/spotlight-card/default",
    "AnimatedShaderHero": "https://21st.dev/community/components/ravikatiyar/animated-shader-hero/default"
}

for name, url in urls.items():
    print(f"Fetching {name}...")
    html = requests.get(url).text
    # In next.js app router, string literals often appear like "use client";\n\nimport... inside self.__next_f.push([...,"\"use client\";\n\n...
    # We can use regex to find "\"use client\";\n\nimport React" or something similar.
    # Actually, a more robust way is to find the `"code"` property from the page's json props.
    # The component page might include `{"code":"\"use client\";\\n..."}`
    match = re.search(r'"code":"(.*?)"', html)
    if match:
        code_str = match.group(1)
        # unescape json
        code_str = json.loads(f'"{code_str}"')
    else:
        # Fallback 1: Next.js script chunks
        # search for code block that usually starts with "use client" or import
        # Note: the string inside next.js chunk is JSON stringified format
        match = re.search(r'("([^"\\]*(\\.[^"\\]*)*)?use client(.*?)export default.*?);\\n(.*?)"', html)
        if match:
             code_str = match.group(0).strip('"')
             code_str = json.loads(f'"{code_str}"')
        else:
             # simple search
             match = re.search(r'"(\\"use client\\".*?)"', html)
             if match:
                 code_str = json.loads('"' + match.group(1) + '"')
             else:
                 code_str = "NOT FOUND"
    
    with open(f"C:/Users/satwi/Downloads/CereBro/CereBro/web-ui/{name}.tsx", "w", encoding="utf-8") as f:
        f.write(code_str)

print("Done")
