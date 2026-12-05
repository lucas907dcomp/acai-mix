"""Roda SQL no banco do açaí pela API de gerenciamento do Supabase.

Uso: python scripts/sql.py arquivo.sql [arquivo2.sql ...]   (ou -c "select 1")
Token: SUPABASE_TOKEN_ACAI em ~/.cofre/cofre.env (nunca no repositório).
--teste: tira BEGIN/COMMIT dos arquivos e roda tudo dentro de BEGIN ... ROLLBACK.
"""
import json, os, re, sys, urllib.request

PROJETO = 'clrmxqmihemigdmvspzj'


def token():
    for linha in open(os.path.expanduser('~/.cofre/cofre.env'), encoding='utf-8'):
        if linha.startswith('SUPABASE_TOKEN_ACAI='):
            return linha.split('=', 1)[1].strip()
    sys.exit('SUPABASE_TOKEN_ACAI não está no cofre')


def rodar(sql):
    req = urllib.request.Request(
        f'https://api.supabase.com/v1/projects/{PROJETO}/database/query',
        data=json.dumps({'query': sql}).encode(),
        headers={'Authorization': f'Bearer {token()}', 'Content-Type': 'application/json',
                 'User-Agent': 'acai-mix-sql'},
    )
    try:
        return json.load(urllib.request.urlopen(req, timeout=60))
    except urllib.error.HTTPError as e:
        return {'erro': e.read().decode()}


if __name__ == '__main__':
    args = sys.argv[1:]
    teste = '--teste' in args
    args = [a for a in args if a != '--teste']
    if args[0] == '-c':
        sql = args[1]
    else:
        sql = '\n'.join(open(a, encoding='utf-8').read() for a in args)
    if teste:
        sql = re.sub(r'^\s*(BEGIN|COMMIT);\s*$', '', sql, flags=re.M | re.I)
        sql = f'BEGIN;\n{sql}\nROLLBACK;'
    print(json.dumps(rodar(sql), ensure_ascii=False, indent=1))
