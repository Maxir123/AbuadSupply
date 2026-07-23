import os, re
base = r'c:\projects\AbuadSupply\backend'
controllers_dir = os.path.join(base, 'controllers')
routes_dir = os.path.join(base, 'routes')

imported_funcs = set()
for root, _, files in os.walk(routes_dir):
    for f in files:
        if f.endswith('.js'):
            content = open(os.path.join(root, f), 'r', encoding='utf-8', errors='ignore').read()
            imports = re.findall(r'const\s*\{([^}]+)\}\s*=\s*require\([\'\"].*?controller.*?[\'\"]\)', content, re.IGNORECASE)
            for imp in imports:
                for func in imp.split(','):
                    imported_funcs.add(func.strip())

report = []
for root, _, files in os.walk(controllers_dir):
    for f in files:
        if not f.endswith('.js'): continue
        path = os.path.join(root, f)
        content = open(path, 'r', encoding='utf-8', errors='ignore').read()
        module = f.replace('.js', '')
        
        exports = re.findall(r'(?:exports\.)?(\w+)\s*=\s*(?:async\s+)?(?:function|\([^)]*\)\s*=>)', content)
        dict_exports = re.findall(r'module\.exports\s*=\s*\{([^}]+)\}', content)
        exports.extend(dict_exports)
        all_exports = set()
        for e in exports:
            for x in e.split(','):
                x = x.strip()
                if x and ':' not in x: all_exports.add(x)
        
        # split by function start
        func_bodies = re.split(r'const\s+\w+\s*=\s*(?:async\s+)?(?:function|\([^)]*\)\s*=>)|exports\.\w+\s*=\s*(?:async\s+)?(?:function|\([^)]*\)\s*=>)', content)
        func_names = re.findall(r'const\s+(\w+)\s*=\s*(?:async\s+)?(?:function|\([^)]*\)\s*=>)|exports\.(\w+)\s*=\s*(?:async\s+)?(?:function|\([^)]*\)\s*=>)', content)
        func_names = [n[0] or n[1] for n in func_names]
        
        for i, name in enumerate(func_names):
            if i+1 < len(func_bodies):
                body = func_bodies[i+1]
                issues = []
                
                if name not in imported_funcs and name in all_exports:
                    issues.append('DEAD CODE: Exported but never imported in routes.')
                
                if 'PointsLedger' in body and 'Loyalty' not in body:
                    issues.append('BUG (Split-Brain): Writes to PointsLedger instead of Loyalty source of truth.')
                
                if re.search(r'catch\s*\([^)]+\)\s*\{\s*console\.(?:log|error)\([^)]+\);?\s*\}', body):
                    if 'res.status' not in body.split('catch')[1] and 'next(' not in body.split('catch')[1]:
                        issues.append('BUG (Silent Failure): Error is caught and logged but not returned to client, allowing execution to proceed.')
                
                if '.save()' in body and not re.search(r'await\s+\w+\.save\(\)', body):
                    issues.append('BUG (Async Correctness): .save() called without await.')
                
                if re.search(r'\.map\s*\(\s*async', body) and 'Promise.all' not in body:
                    issues.append('BUG (Async Correctness): async callback in .map() without Promise.all().')
                
                if 'buildEmailTemplate' in body and 'await buildEmailTemplate' not in body:
                    issues.append('BUG (Async Correctness): buildEmailTemplate called without await or is not a function.')
                    
                if 'email' in name.lower() and 'send' in name.lower() and name not in imported_funcs:
                    issues.append('UNWIRED: Email function never called.')
                    
                if '.updateOne(' in body and not re.search(r'await\s+\w+\.updateOne\(', body):
                    issues.append('BUG (Async Correctness): .updateOne() called without await.')
                
                if issues:
                    report.append(f'- **{module}::{name}**: ' + ' | '.join(issues))
                else:
                    if name in imported_funcs:
                        report.append(f'- **{module}::{name}**: OK')

with open(r'c:\projects\AbuadSupply\scratch\audit_script_out.md', 'w') as out:
    out.write('\n'.join(report))
print('Analysis complete')
