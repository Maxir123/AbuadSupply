with open('c:\\Users\\maxBuisness\\OneDrive\\Documentos\\abuadsupply\\AbuadSupply\\backend\\server.js', 'r', encoding='utf-8') as f:
    content = f.read()

start_idx = content.find('// ======================\n// CORS CONFIGURATION')
end_idx = content.find('// ======================\n// STATIC FILES')

if start_idx != -1 and end_idx != -1:
    cors_block = content[start_idx:end_idx]
    # remove from original location
    content = content.replace(cors_block, '')
    
    # insert
    app_marker = 'const app = express();\nconst server = http.createServer(app);\n'
    app_idx = content.find(app_marker)
    if app_idx != -1:
        insert_pos = app_idx + len(app_marker)
        content = content[:insert_pos] + '\n' + cors_block + content[insert_pos:]
        
        with open('c:\\Users\\maxBuisness\\OneDrive\\Documentos\\abuadsupply\\AbuadSupply\\backend\\server.js', 'w', encoding='utf-8') as f:
            f.write(content)
        print('CORS block moved successfully!')
    else:
        print('Could not find app_marker.')
else:
    print('Could not find CORS boundaries.')
