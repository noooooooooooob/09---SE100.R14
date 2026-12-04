const fs=require('fs');
const p='citizen-desktop-ui.svg'; let svg=fs.readFileSync(p,'utf8');
const W=1360,H=870,C={ink:'#172B4D',muted:'#73839B',blue:'#2563EB',teal:'#0E9F8A',bg:'#F4F7FB',line:'#E3EAF2',white:'#FFFFFF',soft:'#EAF2FF',green:'#0C8A68',greenBg:'#E8F7F1',amber:'#A76305',amberBg:'#FFF5DF',nav:'#F8FAFD'};
let a=[];
const E=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function rect(x,y,w,h,r=12,fill=C.white,stroke='none',sw=1){a.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`)}
function line(x1,y1,x2,y2,color=C.line,sw=1){a.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${sw}"/>`)}
function t(x,y,s,z=13,c=C.ink,w=400,anchor='start'){a.push(`<text x="${x}" y="${y}" font-family="Inter,Arial,sans-serif" font-size="${z}" fill="${c}" font-weight="${w}" text-anchor="${anchor}">${E(s)}</text>`)}
function pill(x,y,w,s,bg=C.greenBg,fg=C.green){rect(x,y,w,25,13,bg);t(x+w/2,y+17,s,10,fg,700,'middle')}
function button(x,y,w,s,primary=false){rect(x,y,w,42,9,primary?C.blue:C.white,primary?C.blue:C.line);t(x+w/2,y+26,s,12,primary?C.white:C.ink,700,'middle')}
function card(x,y,w,h,title,sub=''){rect(x,y,w,h,14,C.white,C.line);t(x+18,y+26,title,15,C.ink,700);if(sub)t(x+18,y+47,sub,11,C.muted)}
a.push('<g transform="translate(100,2942)">');
rect(0,0,W,H,18,C.white,'#DDE5EF',1.2);rect(0,0,W,48,18,'#EEF3F9');rect(0,25,W,24,0,'#EEF3F9');t(20,31,'04A  Chi tiết gói khám',16,C.ink,700);t(W-18,30,'UC04  →  UC05',10,C.blue,700,'end');
rect(0,48,W,70,0,C.white);line(0,118,W,118);rect(0,118,230,H-118,0,C.nav);t(24,83,'✚  SỔ SỨC KHỎE',16,C.ink,750);t(W-170,88,'⌕  Tìm kiếm',12,C.muted,450);rect(W-74,64,36,36,18,'#EAF2FF');t(W-56,87,'AT',11,C.blue,700,'middle');t(W-30,87,'⌄',14,C.muted);
[['Tổng quan','⌂'],['Gói khám','▦'],['Lịch hẹn','◷'],['Sổ sức khỏe','♡'],['Chia sẻ hồ sơ','↗']].forEach((it,i)=>{let yy=164+i*46;if(i===1)rect(14,yy-24,202,38,9,C.soft);t(32,yy,it[1],16,i===1?C.blue:C.muted,600);t(60,yy,it[0],13,i===1?C.blue:C.ink,i===1?650:450)});line(20,430,210,430);t(28,460,'Hỗ trợ',12,C.muted,600);t(32,496,'?   Trung tâm trợ giúp',12,C.ink);t(32,540,'⚙   Cài đặt',12,C.ink);t(30,825,'Phiên bản demo · 1.0',10,C.muted);
t(254,153,'Gói khám  /  Gói khám sức khỏe tổng quát',11,C.muted,500);t(254,187,'Gói khám sức khỏe tổng quát',23,C.ink,750);t(254,212,'Khám sức khỏe định kỳ với 12 dịch vụ được thiết kế cho nhóm đối tượng phù hợp.',12,C.muted);pill(1125,169,165,'ĐANG ÁP DỤNG');
rect(254,232,1056,96,14,'#F7FAFF',C.line);t(278,262,'PHÙ HỢP VỚI HỒ SƠ CỦA BẠN',10,C.teal,750);t(278,299,'Nữ · 40–49 tuổi · Người trưởng thành',14,C.ink,650);line(766,248,766,313);t(790,263,'CHU KỲ',10,C.muted,650);t(790,296,'1 lần / năm',14,C.ink,700);line(977,248,977,313);t(1001,263,'MỨC CHI TRẢ THAM KHẢO',10,C.muted,650);t(1001,296,'220.000 ₫',17,C.ink,750);
card(254,348,690,408,'Dịch vụ trong gói','Danh sách chỉ định khám và chi phí theo gói.');
const items=[['Khám tổng quát','Khám nội tổng hợp và đánh giá sức khỏe','Bắt buộc','80.000 ₫'],['Đo sinh hiệu','Chiều cao, cân nặng, huyết áp, BMI','Bắt buộc','20.000 ₫'],['Xét nghiệm cơ bản','Đường huyết và các chỉ số sàng lọc','Bắt buộc','90.000 ₫'],['Tư vấn sức khỏe','Tư vấn kết quả và hướng theo dõi','Theo chỉ định','30.000 ₫']];
items.forEach((it,i)=>{let y=414+i*72;t(278,y+7,String(i+1).padStart(2,'0'),10,C.blue,700);t(316,y+5,it[0],13,C.ink,650);t(316,y+26,it[1],10,C.muted);pill(648,y-8,105,it[2],it[2]==='Bắt buộc'?C.soft:'#F2F5F9',it[2]==='Bắt buộc'?C.blue:C.muted);t(916,y+6,it[3],11,C.ink,650,'end');if(i<3)line(278,y+43,920,y+43)});
rect(278,714,642,24,7,'#F7FAFF');t(290,731,'Còn 8 dịch vụ khác trong gói',10,C.blue,600);t(278,777,'Chi tiết dịch vụ và chỉ định sẽ được xác nhận tại trạm y tế.',9,C.muted);
card(960,348,350,408,'Thông tin & quyền lợi','');t(982,414,'Đối tượng áp dụng',11,C.muted,550);t(982,435,'Nữ · 40–49 tuổi',12,C.ink,650);line(982,449,1288,449);t(982,479,'Nhóm đối tượng',11,C.muted,550);t(982,500,'Người trưởng thành',12,C.ink,650);line(982,514,1288,514);t(982,544,'Chu kỳ khám',11,C.muted,550);t(982,565,'Một lần trong năm',12,C.ink,650);line(982,579,1288,579);t(982,609,'BHYT / quyền khám miễn phí',11,C.muted,550);t(982,630,'Sẽ kiểm tra khi đăng ký lịch',12,C.teal,650);rect(982,651,306,70,9,C.amberBg);t(996,675,'Mức chi trả là tham khảo',10,C.amber,700);t(996,695,'Quyền lợi thực tế được xác minh trước',9,C.amber);t(996,709,'khi tạo phiếu đăng ký.',9,C.amber);
line(254,775,1310,775);button(254,794,148,'Quay lại danh mục',false);button(1070,794,240,'Đăng ký gói này',true);t(1048,821,'Tiếp tục chọn trạm, ngày và giờ khám  →',9,C.muted,450,'end');
a.push('</g>');
const fragment=a.join('');
svg=svg.replace('height="2978" viewBox="0 0 4388 2978"','height="3902" viewBox="0 0 4388 3902"');
if(!svg.includes('height="3902"')) throw new Error('Expected source board dimensions were not found');
svg=svg.replace('</svg>',fragment+'</svg>');
fs.writeFileSync(p,svg,'utf8');
console.log(`appended package detail artboard to ${p}; bytes=${svg.length}`);
