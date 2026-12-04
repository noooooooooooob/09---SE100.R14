from zipfile import ZipFile
from xml.etree import ElementTree as ET
from pathlib import Path
import pandas as pd

NS={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
def docx_items(path):
    with ZipFile(path) as z:
        root=ET.fromstring(z.read('word/document.xml'))
    body=root.find('w:body',NS)
    items=[]
    for child in body:
        tag=child.tag.split('}')[-1]
        if tag=='p':
            s=''.join(t.text or '' for t in child.findall('.//w:t',NS)).strip()
            if s: items.append(('P',s))
        elif tag=='tbl':
            rows=[]
            for row in child.findall('./w:tr',NS):
                vals=[]
                for cell in row.findall('./w:tc',NS):
                    vals.append(' '.join(''.join(t.text or '' for t in p.findall('.//w:t',NS)) for p in cell.findall('./w:p',NS)).strip())
                rows.append(vals)
            items.append(('T',rows))
    return items

for name in ['2. Mô hình Use case.docx','3-Phân tích.docx']:
    path=Path(r'C:\Users\baoth\Downloads')/name
    print('\n===',name,'===')
    items=docx_items(path)
    for kind,item in items:
        if kind=='P':
            if any(f'UC{i:02d}' in item for i in range(1,10)) or 'Người dân' in item or 'Người Dân' in item:
                print(item)
        else:
            joined=' '.join(' '.join(row) for row in item)
            if any(f'UC{i:02d}' in joined for i in range(1,10)):
                print('[TABLE]')
                for row in item: print(' | '.join(row))
                print('[/TABLE]')

print('\n=== OOAD workbook ===')
path=r'C:\Users\baoth\Downloads\OOAD_Nhóm 09.xlsx'
book=pd.read_excel(path,sheet_name=None,header=None,dtype=object)
for sheet,df in book.items():
    print(f'[{sheet}] rows={len(df)} cols={len(df.columns)}')
    for _,row in df.head(60).iterrows():
        vals=[str(v) if pd.notna(v) else '' for v in row.tolist()]
        if any(vals): print(' | '.join(vals))
