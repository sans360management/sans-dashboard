import re,sys
txt=open(sys.argv[1]).read(); head,*blocks=txt.split('\n## ')
print(head.split('\n')[0])
for l in txt.split("\n"):
    if l.startswith("FAILED") or l.startswith("OTHER"): print(l[:230])
triv=re.compile(r"^(ok|okay|ok\.|k|tq|tqvm|thanks?|thank you|收到 received|received|i'm coming|👌|👌🏻|好的|谢谢|noted|ok noted|ok, noted)\W*$",re.I)
waitp=re.compile(r"let me check|get back|don.?t know when|再通知|等安排|confirm.{0,20}later|给你知道|跟你说|告诉你|有些忙|比较忙|let know|later i reply|reply later|busy now|for the time being|won.?t|先不要|暂时不|暂时没|will let you know|let you know|i will (inform|update|revert|reply|contact|call)|will reply|not now|next time|no thanks|no time|maybe later|考虑|再告诉|再联络|再联系|再让你知道|会和你预约|再看看|稍后|晚点|等下给你|我再|跟.*(老公|先生|家人).*(确认|商量)",re.I)
autoonly=re.compile(r"^(I have submitted my details.*|yes,? hold my slot|hi+|hello|hai|Contact\s.*Phone Number.*|English|Chinese|Malay|中文|华语|Bahasa Melayu|Price concern)$",re.I|re.S)
bday=re.compile(r"birthday|生日|claim gift|claim your wellness gift|internal announcement|training notice|dear sans team",re.I)
for b in blocks:
    lines=b.split('\n')
    if bday.search(b) or lines[0].startswith('Sans ') or 'Sww ' in lines[0]: continue
    cust=[l for l in lines[1:] if '顾客：' in l]
    pend=[l.split('顾客：',1)[1].strip() for l in lines[1:] if '顾客：' in l]
    if (not pend) or all(autoonly.match(x) for x in pend):
        print('A|',lines[0].split(' | 最后')[0],'|',' / '.join(x[:25] for x in pend)); continue
    if cust and triv.match(cust[-1].split('顾客：',1)[1].strip()): print('T|',lines[0].split(' | 最后')[0],'|',cust[-1]); continue
    if cust and waitp.search(cust[-1].split('顾客：',1)[1]): print('W|',lines[0].split(' | 最后')[0],'|',cust[-1].split('顾客：',1)[1][:80]); continue
    if any('appointment is confirmed' in l for l in lines[-2:]): print('BOOKED|',lines[0]); continue
    print('N|',lines[0]); [print('   ',l[:150]) for l in lines[1:]]
