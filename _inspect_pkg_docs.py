from pathlib import Path
from docx import Document
paths=[r'C:\Users\baoth\Downloads\2. Mô hình Use case.docx',r'C:\Users\baoth\Downloads\3-Phân tích.docx',r'C:\Users\baoth\Downloads\5-Thiet-ke-du-lieu.docx',r'C:\Users\baoth\OneDrive\Desktop\5-Thiet-ke-du-lieu.docx',r'C:\Users\baoth\OneDrive\Desktop\Querry.docx']
for name in paths:
 p=Path(name); print('\nFILE',p,p.exists())
 if p.exists() and p.suffix=='.docx':
  d=Document(p); text='\n'.join(x.text for x in d.paragraphs)+'\n'+'\n'.join(c.text for t in d.tables for r in t.rows for c in r.cells)
  for kw in ['GOIKHAM','gói khám','lọc','sàng lọc','đối tượng','dinhDuong','độ tuổi','chỉ định']:
   pos=text.lower().find(kw.lower())
   if pos>=0: print('MATCH',kw, text[max(0,pos-220):pos+600].replace('\n',' | '))
