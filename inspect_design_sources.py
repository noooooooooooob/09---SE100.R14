from zipfile import ZipFile
from xml.etree import ElementTree as ET
from pathlib import Path
import openpyxl

NS={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
BASE=Path(r'C:\Users\baoth\Downloads')

def blocks(path):
    with ZipFile(path) as z:
        root=ET.fromstring(z.read('word/document.xml'))
    body=root.find('w:body',NS)
    out=[]
    for ch in body:
        typ=ch.tag.split('}')[-1]
        if typ=='p':
            s=''.join(t.text or '' for t in ch.findall('.//w:t',NS)).strip()
            if s: out.append(s)
        elif typ=='tbl':
            rows=[]
            for tr in ch.findall('./w:tr',NS):
                vals=[]
                for tc in tr.findall('./w:tc',NS):
                    vals.append(' '.join(''.join(t.text or '' for t in p.findall('.//w:t',NS)) for p in tc.findall('./w:p',NS)).strip())
                rows.append(' | '.join(vals))
            out.append('\n'.join(rows))
    return out

for filename in ['2. Mô hình Use case.docx','3-Phân tích.docx']:
    path=BASE/filename
    content=blocks(path)
    target=Path('tmp')/(filename+'.txt')
    target.parent.mkdir(exist_ok=True)
    target.write_text('\n'.join(content),encoding='utf-8')
    print(f'DOCX {filename}: blocks={len(content)}, chars={sum(map(len,content))}, saved={target}')
    print('CITIZEN/UC MATCHES:')
    for i,s in enumerate(content):
        if any(k.lower() in s.lower() for k in ['NguoiDan','Người dân','UC01','UC02','UC03','UC04','UC05','UC06','UC07','UC08','UC09']):
            print(f'[{i}] {s[:850]}')

path=BASE/'OOAD_Nhóm 09.xlsx'
wb=openpyxl.load_workbook(path,data_only=False,read_only=True)
print(f'XLSX sheets={wb.sheetnames}')
for ws in wb.worksheets:
    print(f'\nSHEET {ws.title} rows={ws.max_row} cols={ws.max_column}')
    for row in ws.iter_rows(values_only=True):
        vals=[str(v).replace('\n',' / ') if v is not None else '' for v in row]
        if any(vals): print(' | '.join(vals))
