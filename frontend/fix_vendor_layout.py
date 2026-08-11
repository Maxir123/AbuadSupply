import os
import re

target_dir = r"c:\projects\AbuadSupply\frontend\src\pages\vendor"

# Pattern matches the start of the className string for the main scrollable div
pattern = re.compile(r'(<div\s+className="flex-1\s+min-h-0\s+overscroll-contain\s+overflow-y-auto\s+)([^"]*)(")')

files_modified = 0

for root, _, files in os.walk(target_dir):
    for file in files:
        if file.endswith('.js') or file.endswith('.jsx'):
            filepath = os.path.join(root, file)
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()

            # We need to skip the small scrollable area in analytics.js
            # which has max-h-[250px]
            def replace_match(match):
                prefix = match.group(1)
                classes = match.group(2)
                suffix = match.group(3)

                if "max-h-[250px]" in classes:
                    return match.group(0) # Skip this one
                
                # Check if it already has pb-24 or similar
                if "pb-24" in classes or "pb-20" in classes:
                    return match.group(0)

                # Add pb-24 md:pb-8 to the end of the classes
                new_classes = classes.strip() + " pb-24 md:pb-8"
                return f"{prefix}{new_classes}{suffix}"

            new_content, count = pattern.subn(replace_match, content)

            if count > 0 and new_content != content:
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(new_content)
                print(f"Modified: {filepath}")
                files_modified += 1

print(f"Total files modified: {files_modified}")
