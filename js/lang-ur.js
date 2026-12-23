/* ArenaX in Urdu. One text per line: English|Urdu. Case, emoji and end punctuation
   are handled by js/i18n.js, so "Play now →" also finds "Play now".
   Patterns: $1 keeps the matched part as it is (names, amounts), @1 translates it. */
(function () {
  'use strict';
  const LINES = String.raw`
Loading ArenaX|ArenaX لوڈ ہو رہا ہے
Toggle mobile menu|مینو کھولیں یا بند کریں
Main navigation|مین مینو
Primary navigation|مین مینو
Close|بند کریں
Close menu|مینو بند کریں
Live|لائیو
Copy UID|UID کاپی کریں
Click to copy UID|UID کاپی کرنے کے لیے دبائیں
Copy your player ID|اپنی پلیئر ID کاپی کریں
Account|اکاؤنٹ
Account settings|اکاؤنٹ کی ترتیبات
Buy AX in the P2P Market|P2P مارکیٹ سے AX خریدیں
Buy AX in P2P Market|P2P مارکیٹ سے AX خریدیں
Notification Center|اطلاعات
Notifications|اطلاعات
Mark all as read|سب کو پڑھا ہوا کریں
Clear all|سب ہٹا دیں
Not now|ابھی نہیں
Create private room|پرائیویٹ روم بنائیں
Player card|پلیئر کارڈ
Search by name or UID…|نام یا UID سے تلاش کریں…
Cancel reply|جواب منسوخ کریں
Emoji|ایموجی
Message the arena…|سب کو پیغام لکھیں…
Send|بھیجیں
Change your picture|اپنی تصویر بدلیں
Live ArenaX market prices|ArenaX مارکیٹ کی لائیو قیمتیں
ArenaX home|ArenaX ہوم
Live ArenaX 8 Ball match preview|ArenaX 8 بال میچ کی لائیو جھلک
ArenaX game preview|ArenaX گیم کی جھلک
Amount in AX|AX کی مقدار
USDT address (withdraw only)|USDT ایڈریس (صرف نکلوانے کے لیے)
Wager AX (0 = free)|شرط AX (0 = مفت)
Enter room code (e.g. ABC123)|روم کوڈ لکھیں (جیسے ABC123)
Amount AX|AX کی مقدار
Price per AX in PKR|فی AX قیمت روپے میں
Receiver UID (e.g. AX101921)|وصول کرنے والے کی UID (جیسے AX101921)
Player UID (e.g. AX443120)|پلیئر کی UID (جیسے AX443120)
ArenaX — Premium Wager Arena|ArenaX — مقابلے کا میدان
Skill gaming & P2P|مہارت کے گیمز اور P2P
Play|کھیلیں
Dashboard|ڈیش بورڈ
Games|گیمز
Wager rooms|شرط والے روم
Rooms|روم
Airdrop|ایئر ڈراپ
Trade|ٹریڈ
P2P Market|P2P مارکیٹ
Market|مارکیٹ
Wallet|والیٹ
Community|کمیونٹی
Friends|دوست
Global chat|گلوبل چیٹ
Chat|چیٹ
You|آپ
players online|پلیئرز آن لائن
Guest|مہمان
Log out|لاگ آؤٹ
Home|ہوم
Your ArenaX overview and featured game.|آپ کے ArenaX کا خلاصہ اور خاص گیم۔
All|سب
Unread|نہ پڑھے ہوئے
Trades|ٹریڈز
Social|سوشل
Rewards|انعامات
Buy AX|AX خریدیں
Sell AX|AX بیچیں
Your arena|آپ کا میدان
Welcome to|خوش آمدید
Welcome|خوش آمدید
Welcome back,|خوش آمدید،
Welcome back|واپسی پر خوش آمدید
Online|آن لائن
Offline|آف لائن
Install ArenaX|ArenaX انسٹال کریں
Full screen, one tap from your home screen|پوری اسکرین، ہوم اسکرین سے ایک ہی ٹیپ میں
Install|انسٹال کریں
Featured game|خاص گیم
8 Ball Pool|8 بال پول
Read the table. Own the final shot.|ٹیبل کو سمجھیں۔ آخری شاٹ آپ کا۔
Play now|ابھی کھیلیں
Rookie|نیا کھلاڑی
Contender|مقابل
Veteran|تجربہ کار
Legend|لیجنڈ
Played|کھیلے
Won|جیتے
Win rate|جیت کی شرح
Total XP|کل XP
Recent activity|حالیہ سرگرمی
Game library|گیمز کی لائبریری
Choose your arena|اپنا میدان چنیں
Play solo, locally, or challenge another player.|اکیلے کھیلیں، ایک ہی فون پر کھیلیں، یا کسی پلیئر کو چیلنج کریں۔
Featured · Ranked|خاص · رینکڈ
Precision, control, and one final shot.|درستگی، کنٹرول، اور ایک آخری شاٹ۔
AI|کمپیوٹر
Local|ایک فون پر
PvP|آن لائن
＋ Room|＋ روم
Room|روم
All games|تمام گیمز
Pick up and play|چنیں اور کھیلیں
Checkers Clash|چیکرز کلیش
Smart tactics in fast rounds.|تیز راؤنڈز میں سمجھدار چالیں۔
Ludo Stars|لوڈو اسٹارز
Ludo Duel|لوڈو ڈوئل
Race, block, and own the board.|دوڑیں، راستہ روکیں، اور بورڈ پر چھا جائیں۔
Glow Hockey|گلو ہاکی
Neon speed and sharp angles.|نیون رفتار اور تیز زاویے۔
Chess Royale|چیس رائل
Pure strategy, move by move.|خالص حکمت عملی، چال در چال۔
Carrom Clash|کیرم کلیش
Strike clean and pocket every coin.|صاف نشانہ لگائیں اور ہر گوٹی پاکٹ کریں۔
AXLITE Airdrop|AXLITE ایئر ڈراپ
Farm tokens, climb tiers, complete missions, and claim season rewards.|ٹوکن جمع کریں، درجے بڑھائیں، مشن پورے کریں، اور سیزن کے انعام لیں۔
Locked|بند
Unlocked|کھل گیا
Shared 10B Pool · Live|مشترکہ 10B پول · لائیو
to unlock|کھلنے میں
A fixed community supply shared by every ArenaX player. Each verified reward reduces the same pool; farming closes forever at 10B.|ایک مقررہ سپلائی جو ArenaX کے ہر پلیئر کی مشترکہ ہے۔ ہر تصدیق شدہ انعام اسی پول سے کم ہوتا ہے؛ 10B پر فارمنگ ہمیشہ کے لیے بند ہو جائے گی۔
AXLITE farmed|AXLITE جمع ہوئے
remaining|باقی
Remaining|باقی
Claim Airdrop|ایئر ڈراپ لیں
Season allocation unlocks when the 10B pool closes|10B پول بند ہونے پر سیزن کا حصہ کھلے گا
Airdrop Status|ایئر ڈراپ کی صورتحال
Farming Live|فارمنگ جاری ہے
One global supply · no per-user pool|ایک عالمی سپلائی · ہر صارف کا الگ پول نہیں
Your Tier|آپ کا درجہ
Bronze|برونز
Silver|سلور
Gold|گولڈ
Platinum|پلاٹینم
Diamond|ڈائمنڈ
Your Contribution|آپ کا حصہ
verified referrals|تصدیق شدہ ریفرلز
Daily Streak|روزانہ کا سلسلہ
Check in today|آج حاضری لگائیں
Tasks Completed|مکمل مشن
Earn bonus AXLITE|بونس AXLITE کمائیں
Leaderboard Rank|لیڈر بورڈ رینک
Top farmers earn more|ٹاپ فارمرز زیادہ کماتے ہیں
Est. Unlock|کھلنے کا اندازہ
At current farm rate|موجودہ رفتار کے حساب سے
Daily Check-In|روزانہ حاضری
Come back every day to keep your streak and earn bonus AXLITE.|سلسلہ برقرار رکھنے اور بونس AXLITE کمانے کے لیے روز آئیں۔
Check In|حاضری لگائیں
Checked In|حاضری لگ گئی
Missions|مشن
Complete daily and weekly objectives for bonus AXLITE.|بونس AXLITE کے لیے روزانہ اور ہفتہ وار مشن پورے کریں۔
Resets in 24h|24 گھنٹے میں نیا ہو گا
Resets weekly|ہر ہفتے نیا ہوتا ہے
Daily|روزانہ
Weekly|ہفتہ وار
Tier Progression|درجوں کی ترقی
Higher tiers multiply your airdrop allocation and unlock badges.|اونچے درجے آپ کا ایئر ڈراپ حصہ بڑھاتے اور بیجز کھولتے ہیں۔
Refer Friends|دوستوں کو بلائیں
Share your code. Every invite that checks in adds AXLITE to the pool.|اپنا کوڈ شیئر کریں۔ حاضری لگانے والا ہر دوست AXLITE لاتا ہے۔
Copy|کاپی کریں
Top Farmers|ٹاپ فارمرز
Rankings update as the community farms toward the goal.|جیسے جیسے کمیونٹی ہدف کی طرف بڑھتی ہے، رینکنگ بدلتی ہے۔
Farm AXLITE by Playing|کھیل کر AXLITE کمائیں
Live games contribute to your personal and community farm count.|لائیو گیمز آپ کی اور کمیونٹی کی گنتی میں شامل ہوتے ہیں۔
Carrom|کیرم
Ludo|لوڈو
Chess|شطرنج
Checkers|چیکرز
Hockey|ہاکی
Your AX balance. Buy AX from traders in the P2P Market.|آپ کا AX بیلنس۔ P2P مارکیٹ کے ٹریڈرز سے AX خریدیں۔
Total Balance|کل بیلنس
Request Withdraw|نکلوانے کی درخواست
Send AX to UID|UID پر AX بھیجیں
AX Balance|AX بیلنس
Spend this to enter games|گیمز میں شامل ہونے کے لیے استعمال کریں
PKR Worth|روپے میں مالیت
USDT Value|USDT میں مالیت
Receive transfers by UID|UID کے ذریعے AX وصول کریں
Recent Wallet Activity|والیٹ کی حالیہ سرگرمی
Add players by UID, chat privately, and send AX directly.|UID سے پلیئرز شامل کریں، نجی بات کریں، اور سیدھا AX بھیجیں۔
Requests|درخواستیں
Add friend|دوست بنائیں
Incoming Requests|آئی ہوئی درخواستیں
Arena chat|ایرینا چیٹ
online now|ابھی آن لائن
Global|گلوبل
Direct messages|ذاتی پیغامات
Pick a friend to chat|بات کرنے کے لیے دوست چنیں
Private messages with your friends show up here.|دوستوں کے ساتھ آپ کے نجی پیغامات یہاں آئیں گے۔
Challenge a friend|دوست کو چیلنج کریں
Pick a game, set the stake and share the code. The winner takes the pot.|گیم چنیں، شرط رکھیں اور کوڈ شیئر کریں۔ جیتنے والا پوری رقم لے گا۔
Room code|روم کوڈ
Open a private table|پرائیویٹ ٹیبل کھولیں
Create room|روم بنائیں
Join room|روم میں جائیں
Pick a game and the stake|گیم اور شرط چنیں
Send the code to your friend|کوڈ دوست کو بھیجیں
Winner gets the full pot|جیتنے والے کو پوری رقم
Stake, each player|شرط، ہر پلیئر کی
Other|دوسری
Winner takes|جیتنے والے کو
Free game|مفت گیم
Paste|پیسٹ کریں
Your friend sees this code after creating the room.|روم بنانے کے بعد آپ کے دوست کو یہ کوڈ نظر آئے گا۔
The stake must be from 5 to 1000 AX.|شرط 5 سے 1000 AX کے درمیان ہو۔
Not ready|تیار نہیں
Waiting for a friend|دوست کا انتظار
Pot|کل رقم
Copy code|کوڈ کاپی کریں
Send invite|دعوت بھیجیں
Code copied!|کوڈ کاپی ہو گیا!
Invite copied!|دعوت کاپی ہو گئی!
Close room|روم بند کریں
Leave room|روم چھوڑیں
The room was closed.|روم بند ہو گیا۔
Open table|کھلی ٹیبل
Potted balls|پاکٹ ہوئی بالز
On a computer|کمپیوٹر پر
Hold the mouse and pull back to shoot. Wheel for fine aim.|شاٹ کے لیے ماؤس دبا کر پیچھے کھینچیں۔ باریک نشانے کے لیے وہیل گھمائیں۔
Easy AI|آسان AI
Pro AI|پرو AI
Expert AI|ماہر AI
Drag on the table to turn the cue, slowly for fine aim. Pull down on the power meter and release to shoot; slide back to zero to cancel. Use Spin to select topspin, backspin or side spin. Groups are assigned by a legal pot after the break.|چھڑی گھمانے کے لیے ٹیبل پر انگلی چلائیں، باریک نشانے کے لیے آہستہ۔ پاور میٹر نیچے کھینچیں اور چھوڑیں تو شاٹ لگے گا؛ منسوخ کرنے کے لیے واپس صفر پر لے جائیں۔ ٹاپ، بیک یا سائیڈ اسپن کے لیے اسپن استعمال کریں۔ بریک کے بعد پہلی صحیح پاکٹ سے گروپ طے ہوتا ہے۔
Move the mouse to aim. Hold the button, pull back and let go to shoot. Turn the wheel or press the left and right arrows for fine aim. Click once to lock the aim. Right-click cancels a shot.|نشانے کے لیے ماؤس ہلائیں۔ شاٹ کے لیے بٹن دبائیں، پیچھے کھینچیں اور چھوڑ دیں۔ باریک نشانے کے لیے وہیل گھمائیں یا دائیں بائیں تیر دبائیں۔ ایک کلک سے نشانہ لاک ہو جاتا ہے۔ رائٹ کلک سے شاٹ منسوخ۔
Level|لیول
Custom Rooms|کسٹم روم
Create private matches and challenge friends directly.|پرائیویٹ میچ بنائیں اور دوستوں کو سیدھا چیلنج کریں۔
+ Create New Room|+ نیا روم بنائیں
Create New Room|نیا روم بنائیں
Join Room|روم میں جائیں
Create a room, share the code, and play your friend head to head.|روم بنائیں، کوڈ شیئر کریں، اور دوست سے آمنے سامنے کھیلیں۔
Create a room|روم بنائیں
Pick a game and set the AX wager for the match.|گیم چنیں اور میچ کی AX شرط رکھیں۔
Share the code|کوڈ شیئر کریں
Send the invite code to your friend via chat or UID.|چیٹ یا UID کے ذریعے دوست کو کوڈ بھیجیں۔
Winner takes all|سب کچھ جیتنے والے کا
Wagered AX moves to the winner automatically.|شرط کا AX خود بخود جیتنے والے کو مل جاتا ہے۔
Your details|آپ کی معلومات
Display name|نام
Phone number|فون نمبر
Needed for JazzCash and Easypaisa withdrawals.|JazzCash اور Easypaisa سے رقم نکلوانے کے لیے ضروری ہے۔
Email address|ای میل
Your email cannot be changed.|ای میل تبدیل نہیں ہو سکتی۔
Save changes|تبدیلیاں محفوظ کریں
Language|زبان
Default|پہلے سے منتخب
Urdu|اردو
The whole app switches to the language you pick.|پوری ایپ آپ کی چنی ہوئی زبان میں ہو جائے گی۔
Password|پاس ورڈ
You sign in with Google, so there is no password to remember.|آپ Google سے لاگ اِن ہوتے ہیں، اس لیے پاس ورڈ یاد رکھنے کی ضرورت نہیں۔
Current password|موجودہ پاس ورڈ
New password|نیا پاس ورڈ
At least 6 characters.|کم از کم 6 حروف۔
Change password|پاس ورڈ بدلیں
How you level up|لیول کیسے بڑھتا ہے
Everything you do in ArenaX earns XP. There are 100 levels, and each one needs more XP than the last.|ArenaX میں آپ کے ہر کام پر XP ملتا ہے۔ کل 100 لیول ہیں، اور ہر لیول پچھلے سے زیادہ XP مانگتا ہے۔
ArenaX on your home screen|ArenaX آپ کی ہوم اسکرین پر
Install the app to open it full screen with one tap.|ایپ انسٹال کریں اور ایک ٹیپ میں پوری اسکرین پر کھولیں۔
Platform|پلیٹ فارم
How it works|یہ کیسے کام کرتا ہے
Log In|لاگ اِن
Join Arena|شامل ہوں
Competition is live|مقابلہ جاری ہے
Play sharp.|دماغ سے کھیلیں۔
Own the arena.|میدان جیتیں۔
Six skill-first games. One connected economy. Challenge players, build your AX balance, and turn every match into measurable progress.|مہارت کے چھ گیمز، ایک ہی معیشت۔ پلیئرز کو چیلنج کریں، اپنا AX بیلنس بڑھائیں، اور ہر میچ سے آگے بڑھیں۔
Create free account|مفت اکاؤنٹ بنائیں
Explore games|گیمز دیکھیں
Join the next generation of competitive players|مقابلہ کرنے والے نئے کھلاڑیوں میں شامل ہوں
Arena preview|ایرینا کی جھلک
Your turn|آپ کی باری
Prize pool|انعامی رقم
AX wallet|AX والیٹ
Win streak|لگاتار جیت
On fire|زبردست فارم
Playable titles|کھیلنے کے گیمز
fixed AXLITE pool|مقررہ AXLITE پول
Player marketplace|پلیئرز کی مارکیٹ
Arena access|ہر وقت کھلا
Choose your game|اپنا گیم چنیں
Six arenas.|چھ میدان۔
One reputation.|ایک پہچان۔
Classic games rebuilt for focused competition, from quick tactical rounds to longer battles of strategy.|کلاسک گیمز مقابلے کے لیے نئے انداز میں، تیز راؤنڈز سے لے کر حکمت عملی کی لمبی لڑائیوں تک۔
Live · Skill & precision|لائیو · مہارت اور درستگی
Read the table, control the cue, and close the match.|ٹیبل سمجھیں، کیو سنبھالیں، اور میچ ختم کریں۔
Live · Strategy & chance|لائیو · حکمت عملی اور قسمت
Race, block, and time every move against the table.|دوڑیں، روکیں، اور ہر چال صحیح وقت پر چلیں۔
Pure strategy. No shortcuts.|خالص حکمت عملی۔ کوئی شارٹ کٹ نہیں۔
Fast reactions, clean angles.|تیز ردعمل، صاف زاویے۔
Precision across the board.|پورے بورڈ پر درستگی۔
Simple rules. Serious depth.|آسان اصول۔ گہری چالیں۔
Beyond the match|میچ سے آگے
Your entire competitive world,|آپ کے مقابلے کی پوری دنیا،
connected.|ایک جگہ۔
Play, progress, trade, and stay close to your rivals without leaving the ArenaX ecosystem.|کھیلیں، آگے بڑھیں، ٹریڈ کریں، اور اپنے حریفوں کے قریب رہیں، سب کچھ ArenaX کے اندر۔
One wallet. Every arena.|ایک والیٹ۔ ہر میدان۔
Keep AX in one clear balance for match entries, rewards, transfers, and marketplace activity.|میچ انٹری، انعام، ٹرانسفر اور مارکیٹ، سب کے لیے ایک ہی AX بیلنس۔
Available balance|دستیاب بیلنس
Live marketplace|لائیو مارکیٹ
See active P2P orders and move at the rate that works for you.|جاری P2P آرڈر دیکھیں اور اپنی پسند کے ریٹ پر سودا کریں۔
Season progression|سیزن کی ترقی
Turn matches, daily activity, and missions into visible rank progress.|میچ، روزانہ کی سرگرمی اور مشن سے اپنا رینک بڑھائیں۔
Friends, chat & private rooms|دوست، چیٹ اور پرائیویٹ روم
Add players by UID, keep the rivalry going in chat, or create a private room for the next head-to-head.|UID سے پلیئرز شامل کریں، چیٹ میں مقابلہ جاری رکھیں، یا اگلے میچ کے لیے پرائیویٹ روم بنائیں۔
Start in minutes|چند منٹ میں شروع کریں
From new account to|نئے اکاؤنٹ سے
first match.|پہلے میچ تک۔
Create your identity|اپنی پہچان بنائیں
Claim your ArenaX account and unique player UID.|اپنا ArenaX اکاؤنٹ اور منفرد پلیئر UID حاصل کریں۔
Pick a game, mode, and competition that fits your style.|اپنے انداز کا گیم، موڈ اور مقابلہ چنیں۔
Play. Progress. Repeat.|کھیلیں۔ بڑھیں۔ پھر کھیلیں۔
Build your stats, balance, streak, and reputation match by match.|ہر میچ کے ساتھ اپنا ریکارڈ، بیلنس، سلسلہ اور نام بنائیں۔
Live community airdrop|کمیونٹی کا لائیو ایئر ڈراپ
The ArenaX drop is|ArenaX ڈراپ
live.|لائیو ہے۔
Join the community, complete eligible activities, and track the remaining allocation as it updates in real time.|کمیونٹی میں شامل ہوں، سرگرمیاں پوری کریں، اور باقی حصہ لائیو دیکھیں۔
Claim your place|اپنی جگہ بنائیں
View details|تفصیل دیکھیں
AXLITE REMAINING|AXLITE باقی
Your next match is waiting.|آپ کا اگلا میچ انتظار میں ہے۔
Create your account and step into ArenaX.|اپنا اکاؤنٹ بنائیں اور ArenaX میں قدم رکھیں۔
Enter the arena|میدان میں آئیں
Premium PvP Wager Platform|آن لائن مقابلوں کا پلیٹ فارم
Sign Up|سائن اپ
© 2026 ArenaX. Built for competition.|© 2026 ArenaX۔ مقابلے کے لیے بنایا گیا۔
Cancel|منسوخ کریں
Confirm|تصدیق کریں
Custom Room|کسٹم روم
Create Room|روم بنائیں
Create|بنائیں
Join|شامل ہوں
Your friend will use the generated code to join.|آپ کا دوست اس کوڈ سے شامل ہو گا۔
Ask the host for their 6-character room code.|میزبان سے 6 حروف کا روم کوڈ لیں۔
Create Marketplace Order|مارکیٹ آرڈر بنائیں
Place Order|آرڈر دیں
Send AX Coins|AX کوائن بھیجیں
Your balance|آپ کا بیلنس
Transfers are instant and cannot be reversed.|ٹرانسفر فوراً ہوتا ہے اور واپس نہیں ہو سکتا۔
Send AX|AX بھیجیں
A friend request will be sent to this player. They can message and receive AX from you.|اس پلیئر کو دوستی کی درخواست جائے گی۔ قبول ہونے پر آپ پیغام اور AX بھیج سکیں گے۔
Send Request|درخواست بھیجیں
Instant|فوری
Bank Transfer / IBFT|بینک ٹرانسفر / IBFT
Bank Transfer|بینک ٹرانسفر
Bank|بینک
Six live games. Pick one and play.|چھ لائیو گیمز۔ ایک چنیں اور کھیلیں۔
One community. One fixed 10B AXLITE farming pool.|ایک کمیونٹی۔ ایک مقررہ 10B AXLITE پول۔
Buy and sell AX with other players. Escrow protected.|دوسرے پلیئرز سے AX خریدیں اور بیچیں۔ ایسکرو کی حفاظت کے ساتھ۔
Your AX balance. Buy AX in the P2P Market.|آپ کا AX بیلنس۔ P2P مارکیٹ سے AX خریدیں۔
Find players by UID and manage social connections.|UID سے پلیئرز ڈھونڈیں اور دوستیاں سنبھالیں۔
Community messages, banter, and quick reactions.|کمیونٹی کے پیغام، گپ شپ اور فوری ردعمل۔
Create private matches and invite friends directly.|پرائیویٹ میچ بنائیں اور دوستوں کو بلائیں۔
Your details, language and level.|آپ کی معلومات، زبان اور لیول۔
Welcome to ArenaX!|ArenaX میں خوش آمدید!
Explore games, trade AX in the marketplace, and farm AXLITE rewards.|گیمز دیکھیں، مارکیٹ میں AX کی ٹریڈ کریں، اور AXLITE انعام کمائیں۔
You're all caught up|آپ نے سب دیکھ لیا
Earlier|پہلے کی
Today|آج
View|دیکھیں
All notifications marked as read|تمام اطلاعات پڑھی ہوئی ہو گئیں
Notifications cleared|اطلاعات ہٹا دی گئیں
Withdraw AX|AX نکلوائیں
AX purchase request submitted|AX خریدنے کی درخواست بھیج دی گئی
Withdraw request submitted|نکلوانے کی درخواست بھیج دی گئی
Enter a receiver UID.|وصول کرنے والے کی UID لکھیں۔
Enter a valid amount (min 1 AX).|درست مقدار لکھیں (کم از کم 1 AX)۔
You can only send AX to friends. Add them first.|AX صرف دوستوں کو بھیجا جا سکتا ہے۔ پہلے انہیں دوست بنائیں۔
Sending…|بھیجا جا رہا ہے…
We could not reach ArenaX. Check your balance before you try again.|ArenaX سے رابطہ نہیں ہو سکا۔ دوبارہ کوشش سے پہلے اپنا بیلنس دیکھیں۔
The transfer did not go through. Check your balance before you try again.|ٹرانسفر نہیں ہو سکا۔ دوبارہ کوشش سے پہلے اپنا بیلنس دیکھیں۔
Not confirmed|تصدیق نہیں ہوئی
Not sent|نہیں بھیجا گیا
AX Coins Sent|AX کوائن بھیج دیے گئے
View Balance|بیلنس دیکھیں
Successfully sent to|کامیابی سے بھیج دیا گیا:
Balance updated in Supabase|بیلنس اپ ڈیٹ ہو گیا
AX Coins Received|AX کوائن موصول ہوئے
Enter a UID.|UID لکھیں۔
UID must start with AX (e.g. AX840364).|UID کو AX سے شروع ہونا چاہیے (جیسے AX840364)۔
You can't add yourself.|آپ خود کو شامل نہیں کر سکتے۔
Already in your friends list.|یہ پہلے سے آپ کے دوست ہیں۔
Could not reach the server. Try again.|سرور سے رابطہ نہیں ہو سکا۔ دوبارہ کوشش کریں۔
No player with that UID.|اس UID کا کوئی پلیئر نہیں۔
Your login expired. Log out and log in again, then retry.|آپ کا لاگ اِن ختم ہو گیا۔ لاگ آؤٹ کر کے دوبارہ لاگ اِن کریں، پھر کوشش کریں۔
Could not send the request. Try again.|درخواست نہیں جا سکی۔ دوبارہ کوشش کریں۔
No pending friend requests|کوئی درخواست باقی نہیں
Decline|رد کریں
Accept|قبول کریں
Friend request declined|دوستی کی درخواست رد کر دی گئی
Friend Request|دوستی کی درخواست
View Friends|دوست دیکھیں
Friend Request Accepted|دوستی کی درخواست قبول ہو گئی
Invalid server response|سرور کا جواب درست نہیں
Select a game.|گیم چنیں۔
Wager cannot be negative.|شرط منفی نہیں ہو سکتی۔
Creating…|بن رہا ہے…
Creating...|بن رہا ہے…
Network error|نیٹ ورک کا مسئلہ
Failed to create room.|روم نہیں بن سکا۔
Enter a valid room code.|درست روم کوڈ لکھیں۔
Joining…|شامل ہو رہے ہیں…
Failed to join room.|روم میں شامل نہیں ہو سکے۔
Host|میزبان
Waiting…|انتظار…
Waiting...|انتظار…
vs|بمقابلہ
Leave|چھوڑیں
Free game — no wager|مفت گیم، کوئی شرط نہیں
Room Code|روم کوڈ
Copy Code|کوڈ کاپی کریں
Ready|تیار
Not joined yet|ابھی نہیں آئے
Waiting for player|پلیئر کا انتظار
Opponent|مخالف
Marking ready…|تیار کیا جا رہا ہے…
Could not mark ready|تیار نہیں ہو سکا
Waiting for opponent…|مخالف کا انتظار…
Left room.|روم چھوڑ دیا۔
your login expired. Log out and log in again|آپ کا لاگ اِن ختم ہو گیا۔ لاگ آؤٹ کر کے دوبارہ لاگ اِن کریں
no connection to the server|سرور سے رابطہ نہیں
server error|سرور کا مسئلہ
Retry|دوبارہ کوشش
ArenaX was updated. Refreshing…|ArenaX اپ ڈیٹ ہوا ہے۔ ریفریش ہو رہا ہے…
No friends found|کوئی دوست نہیں ملا
No friends yet|ابھی کوئی دوست نہیں
Try a different name or UID|کوئی اور نام یا UID آزمائیں
Pending|زیر التوا
Friend|دوست
Remove friend|دوستی ختم کریں
Available once they accept|ان کے قبول کرنے کے بعد دستیاب ہو گا
Message|پیغام
Friend removed|دوستی ختم کر دی گئی
Find players|پلیئرز ڈھونڈیں
You:|آپ:
No messages yet|ابھی کوئی پیغام نہیں
Friend not found|دوست نہیں ملا
Back|واپس
Start the conversation|بات شروع کریں
Say hi. Only the two of you can see this chat.|سلام کریں۔ یہ چیٹ صرف آپ دونوں دیکھ سکتے ہیں۔
You can only chat with accepted friends|آپ صرف ان دوستوں سے بات کر سکتے ہیں جنہوں نے درخواست قبول کی ہو
Open Chat|چیٹ کھولیں
Player|پلیئر
Just now|ابھی ابھی
Tap the board or drag the striker to aim — release to shoot|نشانہ لینے کے لیے بورڈ پر ٹیپ کریں یا اسٹرائیکر کھینچیں، چھوڑنے پر شاٹ لگے گا
Replying to|جواب:
React|ردعمل
Reply|جواب
BOT|بوٹ
Sent a chat message|چیٹ پیغام بھیجا
UID copied|UID کاپی ہو گئی
Signing Out|لاگ آؤٹ ہو رہا ہے
Signing out|لاگ آؤٹ ہو رہا ہے
Signed out|لاگ آؤٹ ہو گئے
Safely securing your ArenaX session...|آپ کا ArenaX سیشن محفوظ کیا جا رہا ہے…
You reached the highest level in the arena|آپ سب سے اونچے لیول پر پہنچ گئے
Choose a picture file.|تصویر کی فائل چنیں۔
That picture is too large. Choose one under 12 MB.|تصویر بہت بڑی ہے۔ 12 MB سے چھوٹی چنیں۔
Saving your picture…|تصویر محفوظ ہو رہی ہے…
The picture could not be saved. Try again.|تصویر محفوظ نہیں ہو سکی۔ دوبارہ کوشش کریں۔
New picture saved.|نئی تصویر محفوظ ہو گئی۔
Name must be at least 3 characters.|نام کم از کم 3 حروف کا ہو۔
Enter a valid phone number, like 0300 1234567.|درست فون نمبر لکھیں، جیسے 0300 1234567۔
Nothing to save yet.|ابھی محفوظ کرنے کو کچھ نہیں۔
Saving…|محفوظ ہو رہا ہے…
Could not save. Try again.|محفوظ نہیں ہو سکا۔ دوبارہ کوشش کریں۔
We could not reach ArenaX. Check your connection and try again.|ArenaX سے رابطہ نہیں ہو سکا۔ انٹرنیٹ دیکھ کر دوبارہ کوشش کریں۔
Saved on all your devices.|آپ کے تمام آلات پر محفوظ ہو گیا۔
Enter your current password.|اپنا موجودہ پاس ورڈ لکھیں۔
Use at least 6 characters for your password.|پاس ورڈ کم از کم 6 حروف کا رکھیں۔
Password changed.|پاس ورڈ بدل گیا۔
Play 3 Games|3 گیمز کھیلیں
Complete any matches|کوئی بھی میچ پورے کریں
Win 1 Match|1 میچ جیتیں
Win any game mode|کسی بھی موڈ میں جیتیں
Daily login bonus|روزانہ لاگ اِن بونس
Farm 10K AXLITE|10K AXLITE جمع کریں
Contribute to the pool|پول میں حصہ ڈالیں
Win 10 Matches|10 میچ جیتیں
Show dominance|اپنی طاقت دکھائیں
Invite 3 Friends|3 دوستوں کو بلائیں
Grow the arena|میدان بڑھائیں
Farm 250K AXLITE|250K AXLITE جمع کریں
Big contribution|بڑا حصہ
Reach Gold Tier|گولڈ درجے پر پہنچیں
Farm 500K AXLITE|500K AXLITE جمع کریں
The 10B AXLITE pool is fully farmed|10B AXLITE پول پورا ہو چکا ہے
Log in to farm AXLITE|AXLITE کمانے کے لیے لاگ اِن کریں
Farming event rejected|یہ انعام قبول نہیں ہوا
This reward was already recorded|یہ انعام پہلے ہی درج ہے
Unable to record AXLITE reward|AXLITE انعام درج نہیں ہو سکا
Already checked in today|آج کی حاضری لگ چکی ہے
Daily Check-In Claimed|روزانہ حاضری کا انعام مل گیا
View Airdrop|ایئر ڈراپ دیکھیں
Goal not reached yet|ہدف ابھی پورا نہیں ہوا
Airdrop already claimed|ایئر ڈراپ پہلے ہی لیا جا چکا ہے
AXLITE airdrop claimed successfully!|AXLITE ایئر ڈراپ مل گیا!
Pool Closed|پول بند ہے
All 10B AXLITE have been farmed|تمام 10B AXLITE جمع ہو چکے
Claimed|لے لیا
Max tier reached|سب سے اونچا درجہ
friend invited|دوست بلایا
friends invited|دوست بلائے
Streak active|سلسلہ جاری ہے
Airdrop Claimed|ایئر ڈراپ لے لیا
Your season allocation is secured.|آپ کا سیزن کا حصہ محفوظ ہے۔
Pool closed — claim your allocation|پول بند ہو گیا، اپنا حصہ لیں
Claim opens after the shared 10B pool closes|مشترکہ 10B پول بند ہونے کے بعد ملے گا
Claim|لیں
No referrals yet. Share your code to start earning.|ابھی کوئی ریفرل نہیں۔ کمانے کے لیے اپنا کوڈ شیئر کریں۔
Closed|بند
per AX|فی AX
Fast|تیز
Continue|جاری رکھیں
New rank unlocked|نیا رینک کھل گیا
Level up!|لیول بڑھ گیا!
Your new rank is|آپ کا نیا رینک:
View Account|اکاؤنٹ دیکھیں
Sell|بیچیں
Buy|خریدیں
Enter a valid AX amount and exchange rate|درست AX مقدار اور ریٹ لکھیں
View Orders|آرڈر دیکھیں
Enter valid amount and price|درست مقدار اور قیمت لکھیں
Marketplace order created|مارکیٹ آرڈر بن گیا
No live orders|کوئی لائیو آرڈر نہیں
Dashboard error|ڈیش بورڈ کا مسئلہ
Dashboard failed to load|ڈیش بورڈ لوڈ نہیں ہو سکا
unknown error|نامعلوم مسئلہ
Show password|پاس ورڈ دکھائیں
Log in - ArenaX|لاگ اِن - ArenaX
Your table|آپ کی ٹیبل
is waiting.|انتظار میں ہے۔
Pool, chess, carrom, ludo, checkers and hockey. One AX wallet for all of them.|پول، شطرنج، کیرم، لوڈو، چیکرز اور ہاکی۔ سب کے لیے ایک AX والیٹ۔
New to ArenaX?|ArenaX پر نئے ہیں؟
Create an account|اکاؤنٹ بنائیں
Continue with Google|Google کے ساتھ جاری رکھیں
or log in with email|یا ای میل سے لاگ اِن کریں
Email or username|ای میل یا یوزر نیم
Show|دکھائیں
Hide|چھپائیں
Hide password|پاس ورڈ چھپائیں
Create account - ArenaX|اکاؤنٹ بنائیں - ArenaX
Take|پہلا شاٹ
the first shot.|آپ لگائیں۔
Play the AI, share a screen with a friend, or challenge someone online.|کمپیوٹر سے کھیلیں، دوست کے ساتھ ایک ہی اسکرین پر کھیلیں، یا کسی کو آن لائن چیلنج کریں۔
Create your account|اپنا اکاؤنٹ بنائیں
Already have an account?|پہلے سے اکاؤنٹ ہے؟
Sign up with Google|Google کے ساتھ سائن اپ کریں
or sign up with email|یا ای میل سے سائن اپ کریں
Username|یوزر نیم
Email|ای میل
Phone|فون
Optional|اختیاری
(optional)|(اختیاری)
Needed later for EasyPaisa or JazzCash withdrawals.|بعد میں EasyPaisa یا JazzCash سے رقم نکلوانے کے لیے ضروری۔
I agree to the ArenaX terms and privacy policy.|میں ArenaX کی شرائط اور پرائیویسی پالیسی سے متفق ہوں۔
Create account|اکاؤنٹ بنائیں
Toggle sound|آواز کھولیں یا بند کریں
Back to game modes|گیم موڈز پر واپس
Set cue ball spin|کیو بال کی اسپن سیٹ کریں
Shot power: drag down, release to shoot. Keyboard: arrows set power, Enter shoots.|شاٹ کی طاقت: نیچے کھینچیں، چھوڑنے پر شاٹ لگے گا۔ کی بورڈ: ایروز سے طاقت، Enter سے شاٹ۔
Fine tune aim|نشانہ باریکی سے درست کریں
Done setting spin|اسپن سیٹ ہو گئی
Cue ball contact point. Tap or use arrow keys to set spin.|کیو بال پر لگنے کی جگہ۔ اسپن کے لیے ٹیپ کریں یا ایرو کیز استعمال کریں۔
8 Ball Pool - ArenaX|8 بال پول - ArenaX
Balance|بیلنس
ARENA X · BILLIARDS CLUB|ARENA X · بلیئرڈز کلب
Your table. Your shot.|آپ کی ٹیبل۔ آپ کا شاٹ۔
Find your angle. Feel every shot.|اپنا زاویہ ڈھونڈیں۔ ہر شاٹ محسوس کریں۔
Play vs AI|کمپیوٹر سے کھیلیں
Play vs Computer|کمپیوٹر سے کھیلیں
Practice your aim against ArenaX AI.|ArenaX کمپیوٹر کے خلاف نشانے کی مشق کریں۔
2 Player Local|ایک فون پر 2 پلیئرز
Local 2-Player|ایک فون پر 2 پلیئرز
Local 2 Player|ایک فون پر 2 پلیئرز
Play vs Player (Local)|دوست سے کھیلیں (ایک فون پر)
Pass the phone and share one table.|فون باری باری لیں اور ایک ہی ٹیبل پر کھیلیں۔
Play Online|آن لائن کھیلیں
Find a live opponent and compete.|لائیو مخالف ڈھونڈیں اور مقابلہ کریں۔
Touch to aim · Pull back to shoot · Play in landscape|نشانے کے لیے چھوئیں · شاٹ کے لیے کھینچیں · فون لٹا کر کھیلیں
Choose difficulty|مشکل کی سطح چنیں
Pick the opponent that fits your current skill.|اپنی مہارت کے مطابق مخالف چنیں۔
Easy|آسان
Medium|درمیانہ
Hard|مشکل
Competitive|مقابلے والا
Expert|ماہر
Relaxed aim and forgiving shots|آرام دہ نشانہ اور آسان شاٹ
Balanced decisions and accuracy|متوازن فیصلے اور درستگی
Sharper angles and fewer mistakes|تیز زاویے اور کم غلطیاں
Start vs AI|کمپیوٹر سے شروع کریں
Player 1|پلیئر 1
Player 2|پلیئر 2
Yet to decide|ابھی طے نہیں
Spin|اسپن
Your Balls|آپ کی بالز
Pull ↓|کھینچیں ↓
Opponent Balls|مخالف کی بالز
Precision|باریک نشانہ
Aim on the table. Pull down to shoot.|ٹیبل پر نشانہ لیں۔ شاٹ کے لیے نیچے کھینچیں۔
New Game|نیا گیم
Quit|چھوڑیں
Cue ball spin|کیو بال کی اسپن
Done|ہو گیا
Topspin|ٹاپ اسپن
Backspin|بیک اسپن
Center ball|درمیان میں
Reset to center|درمیان میں لائیں
Game Over|گیم ختم
Play Again|دوبارہ کھیلیں
Main Menu|مین مینو
Mode selection|موڈ کا انتخاب
Turn your phone upright|فون سیدھا کریں
Choose how you want to play in portrait mode.|فون سیدھا رکھ کر چنیں کہ کیسے کھیلنا ہے۔
Landscape required|فون لٹانا ضروری ہے
Turn your phone sideways|فون کو لٹا کر پکڑیں
The table opens automatically when your phone is horizontal.|فون لٹاتے ہی ٹیبل خود کھل جائے گی۔
Objective|مقصد
Pot all of your balls (solids or stripes), then legally pot the black 8-ball to win.|اپنی تمام بالز (سادہ یا دھاری دار) پاکٹ کریں، پھر کالی 8 بال صحیح طریقے سے پاکٹ کر کے جیتیں۔
How to play|کیسے کھیلیں
Touch the table to aim. Pull down on the power meter and release to shoot; slide back to zero to cancel. Use Precision for small adjustments, and Spin to select topspin, backspin or side spin. Groups are assigned by a legal pot after the break.|نشانے کے لیے ٹیبل کو چھوئیں۔ پاور میٹر نیچے کھینچیں اور چھوڑیں تو شاٹ لگے گا؛ منسوخ کرنے کے لیے واپس صفر پر لے جائیں۔ چھوٹی درستگی کے لیے باریک نشانہ، اور ٹاپ، بیک یا سائیڈ اسپن کے لیے اسپن استعمال کریں۔ بریک کے بعد پہلی صحیح پاکٹ سے گروپ طے ہوتا ہے۔
Fouls|فاؤل
Scratching or hitting the wrong ball first gives your opponent ball-in-hand. Potting the 8-ball early loses the game.|کیو بال پاکٹ ہو جائے یا پہلے غلط بال لگے تو مخالف کیو بال کہیں بھی رکھ سکتا ہے۔ 8 بال وقت سے پہلے پاکٹ ہو تو آپ ہار جائیں گے۔
Wager|شرط
Winner takes the pot (wager × 2). Min 5 AX, max 1000 AX.|جیتنے والا پوری رقم (شرط × 2) لیتا ہے۔ کم از کم 5 AX، زیادہ سے زیادہ 1000 AX۔
Pause|روکیں
Reset|ری سیٹ
Reset Round|راؤنڈ ری سیٹ
Lobby|لابی
Neon Air Hockey — First to 7 wins|نیون ایئر ہاکی، پہلے 7 گول کرنے والا جیتے گا
AI DIFFICULTY|کمپیوٹر کی سطح
Vs Computer:|کمپیوٹر کے خلاف:
Drag / move mouse to control your glowing mallet (bottom).|اپنا چمکتا میلٹ (نیچے) چلانے کے لیے انگلی یا ماؤس گھسیٹیں۔
Vs Player:|پلیئر کے خلاف:
Player 1 (bottom, cyan) uses mouse/touch. Player 2 (top, pink) uses Arrow Keys or WASD — or touch the top half on a touchscreen.|پلیئر 1 (نیچے، نیلا) ماؤس یا ٹچ استعمال کرے۔ پلیئر 2 (اوپر، گلابی) ایرو کیز یا WASD، یا ٹچ اسکرین کا اوپر والا حصہ۔
Stuck?|پھنس گئے؟
Tap "Reset" anytime — it won't affect the score.|کسی بھی وقت "ری سیٹ" دبائیں، اسکور پر اثر نہیں پڑے گا۔
GOAL!|گول!
PAUSED|رکا ہوا ہے
Resume|جاری رکھیں
Player Wins!|پلیئر جیت گیا!
Rematch|دوبارہ میچ
Neon air hockey built for mobile and now adapted for desktop too. The table stays centered while the extra controls and instructions live in a side panel on larger screens.|موبائل کے لیے بنی نیون ایئر ہاکی، اب کمپیوٹر پر بھی۔ ٹیبل درمیان میں رہتی ہے اور باقی بٹن اور ہدایات بڑی اسکرین پر سائیڈ پینل میں ہیں۔
Live Score|لائیو اسکور
Top Player|اوپر والا پلیئر
Player 2 / AI|پلیئر 2 / کمپیوٹر
Bottom Player|نیچے والا پلیئر
Round|راؤنڈ
First to 7|پہلے 7 گول
Desktop Controls|کمپیوٹر کے کنٹرول
Bottom player uses mouse. In local mode, the top player can use Arrow Keys or WASD.|نیچے والا پلیئر ماؤس استعمال کرے۔ لوکل موڈ میں اوپر والا پلیئر ایرو کیز یا WASD استعمال کر سکتا ہے۔
Quick Tips|فوری مشورے
Use Reset Round if the puck gets awkward, and toggle sound from the speaker button on the table.|پک پھنس جائے تو راؤنڈ ری سیٹ کریں، اور آواز ٹیبل کے اسپیکر بٹن سے بدلیں۔
Best desktop experience: keep the browser window tall enough so the full table stays visible without clipping.|کمپیوٹر پر بہترین تجربے کے لیے براؤزر کی ونڈو اتنی لمبی رکھیں کہ پوری ٹیبل نظر آئے۔
GO!|شروع!
Online match|آن لائن میچ
Computer|کمپیوٹر
RESET!|ری سیٹ!
Score more goals than your opponent before the match ends. First to the goal limit wins the pot.|میچ ختم ہونے سے پہلے مخالف سے زیادہ گول کریں۔ پہلے مقررہ گول کرنے والا رقم جیتتا ہے۔
Drag your mallet (bottom half) to defend your goal and knock the puck into the opponent's net.|اپنا میلٹ (نیچے والا حصہ) گھسیٹ کر گول بچائیں اور پک مخالف کے گول میں ماریں۔
ArenaX — Carrom Clash|ArenaX — کیرم کلیش
Strike · Pocket · Dominate|نشانہ · پاکٹ · جیت
Difficulty|مشکل کی سطح
Use mouse or touch: tap to place, drag back to aim, release to strike.|ماؤس یا ٹچ: رکھنے کے لیے ٹیپ، نشانے کے لیے پیچھے کھینچیں، چھوڑنے پر شاٹ۔
Queen Active|کوئین باقی ہے
Tap to position striker, then drag back to aim and release to shoot|اسٹرائیکر رکھنے کے لیے ٹیپ کریں، پھر پیچھے کھینچ کر نشانہ لیں اور چھوڑ دیں
You Win!|آپ جیت گئے!
Menu|مینو
Pocket all of your coins before your opponent does. First to 25 points wins the pot.|مخالف سے پہلے اپنی تمام گوٹیاں پاکٹ کریں۔ پہلے 25 پوائنٹ بنانے والا رقم جیتتا ہے۔
Tap the board to place the striker on your baseline, drag back to aim, and release to shoot.|اسٹرائیکر اپنی لائن پر رکھنے کے لیے بورڈ پر ٹیپ کریں، نشانے کے لیے پیچھے کھینچیں، اور چھوڑ دیں۔
Queen|کوئین
The red queen is worth bonus points — you must cover it by pocketing one of your coins on the following shot.|لال کوئین کے بونس پوائنٹ ہیں، مگر اگلے شاٹ میں اپنی ایک گوٹی پاکٹ کر کے اسے کور کرنا ضروری ہے۔
Back to ArenaX|ArenaX پر واپس
Checkers Clash — ArenaX|چیکرز کلیش — ArenaX
CHECKERS|چیکرز
CLASH|کلیش
New Match|نیا میچ
Choose a mode|موڈ چنیں
Start a match to begin.|شروع کرنے کے لیے میچ چنیں۔
Match Log|میچ کا ریکارڈ
Modes|موڈز
Classic captures, premium ArenaX visuals. Choose your battle.|کلاسک چیکرز، ArenaX کے خوبصورت انداز میں۔ اپنا مقابلہ چنیں۔
Pure strategy, move by move. Choose your battle.|خالص حکمتِ عملی، چال در چال۔ اپنا مقابلہ چنیں۔
Battle the computer with 3 difficulty levels.|کمپیوٹر سے مقابلہ، 3 مشکل سطحوں میں۔
Pass & Play|باری باری کھیلیں
Two players on the same device.|ایک ہی فون پر دو پلیئرز۔
Quick Match against another player.|دوسرے پلیئر کے خلاف فوری میچ۔
How sharp should the opponent be?|مخالف کتنا تیز ہو؟
Casual play|آرام دہ کھیل
Smart captures|سمجھدار چالیں
Sharper tactics|تیز چالیں
Start Match|میچ شروع کریں
Bolt (Easy)|Bolt (آسان)
Vex (Medium)|Vex (درمیانہ)
Nova (Hard)|Nova (مشکل)
DARK|گہرے
LIGHT|ہلکے
White|سفید
Black|سیاہ
ran out of time — auto move.|کا وقت ختم، چال خود چلی گئی۔
crowned a king!|کا بادشاہ بن گیا!
with a capture|اور گوٹی ماری
Forced capture|مارنا لازمی ہے
Continue the jump chain with the highlighted piece.|نمایاں گوٹی سے چھلانگ جاری رکھیں۔
wins the match.|نے میچ جیت لیا۔
wins the match!|نے میچ جیت لیا!
Victory!|جیت گئے!
Defeat|ہار گئے
Draw|برابر
Open the menu to start another match.|نیا میچ شروع کرنے کے لیے مینو کھولیں۔
You won|آپ جیت گئے
Player 2 won|پلیئر 2 جیت گیا
Select a piece, then tap a highlighted square.|گوٹی چنیں، پھر نمایاں خانے پر ٹیپ کریں۔
AI is thinking…|کمپیوٹر سوچ رہا ہے…
AI is thinking...|کمپیوٹر سوچ رہا ہے…
AI Thinking|کمپیوٹر سوچ رہا ہے
— Dark moves first.|— پہلی چال گہرے رنگ کی۔
Player 1 vs Player 2|پلیئر 1 بمقابلہ پلیئر 2
Select AI or local mode|کمپیوٹر یا لوکل موڈ چنیں
Open the match menu to begin.|شروع کرنے کے لیے میچ مینو کھولیں۔
Capture all of your opponent's pieces or block them so they have no legal moves. You play Dark and move first.|مخالف کی تمام گوٹیاں ماریں یا انہیں ایسے روکیں کہ کوئی چال نہ بچے۔ آپ گہرے رنگ سے پہلے چلتے ہیں۔
Select one of your pieces, then tap a highlighted square to move. Moves are diagonal on dark squares.|اپنی گوٹی چنیں، پھر نمایاں خانے پر ٹیپ کریں۔ چالیں گہرے خانوں پر ترچھی ہوتی ہیں۔
Jumps & Kings|چھلانگ اور بادشاہ
Jump over an enemy piece to capture it — jumps are forced when available. Reach the far row to crown a King, which can move backwards too.|مخالف کی گوٹی پر سے چھلانگ لگا کر اسے ماریں۔ چھلانگ ممکن ہو تو لازمی ہے۔ آخری قطار پر پہنچ کر بادشاہ بنتا ہے جو پیچھے بھی چل سکتا ہے۔
Chess Royale - ArenaX|چیس رائل - ArenaX
Royale|رائل
Premium ArenaX strategy board with local and AI play.|ArenaX کا شطرنج بورڈ، ایک فون پر یا کمپیوٹر کے ساتھ۔
Start Game|گیم شروع کریں
White to move|سفید کی چال
Black to move|سیاہ کی چال
How it plays|کیسے چلتا ہے
Select a piece to see legal moves. Captures, checks, checkmate, stalemate, castling, en passant, and promotion are supported. AI strength scales by search quality and move scoring.|درست چالیں دیکھنے کے لیے مہرہ چنیں۔ مارنا، شہ، مات، اسٹیل میٹ، کیسلنگ، این پیساں اور پروموشن سب شامل ہیں۔ کمپیوٹر کی طاقت سطح کے ساتھ بڑھتی ہے۔
Match Setup|میچ کی ترتیب
Game Mode|گیم موڈ
Play Online (Quick Match)|آن لائن کھیلیں (فوری میچ)
Mode: vs AI|موڈ: کمپیوٹر کے خلاف
Players|پلیئرز
Bottom side|نیچے والی طرف
Top side|اوپر والی طرف
Move Log|چالوں کا ریکارڈ
Checkmate your opponent's king. You play White and move first.|مخالف کے بادشاہ کو مات دیں۔ آپ سفید سے پہلے چلتے ہیں۔
Tap a piece to see its legal moves, then tap a highlighted square to move. All standard rules apply: castling, en passant, promotion.|مہرے پر ٹیپ کر کے اس کی چالیں دیکھیں، پھر نمایاں خانے پر ٹیپ کریں۔ تمام عام اصول لاگو ہیں: کیسلنگ، این پیساں، پروموشن۔
AI:|کمپیوٹر:
Easy, Medium or Hard engine.|آسان، درمیانہ یا مشکل۔
Local:|ایک فون پر:
Pass-and-play with a friend.|دوست کے ساتھ باری باری کھیلیں۔
Ludo Stars — ArenaX|لوڈو اسٹارز — ArenaX
STARS|اسٹارز
Start a match to begin rolling.|ڈائس پھینکنے کے لیے میچ شروع کریں۔
The classic race — ArenaX style. Choose your battle.|کلاسک لوڈو، ArenaX کے انداز میں۔ اپنا مقابلہ چنیں۔
Single player against the computer — 3 difficulty levels.|کمپیوٹر کے خلاف اکیلے، 3 مشکل سطحیں۔
How ruthless should the machine be?|کمپیوٹر کتنا سخت ہو؟
Casual rolls|آرام دہ
Plays smart|سمجھدار
No mercy|کوئی رعایت نہیں
You conquered the board.|آپ نے بورڈ فتح کر لیا۔
Exit|باہر جائیں
Tap the dice.|ڈائس پر ٹیپ کریں۔
Tap the dice|ڈائس پر ٹیپ کریں
rolled three 6s in a row — turn forfeited!|نے لگاتار تین 6 پھینکے، باری ختم!
rolled|نے پھینکا
— no valid moves.|، کوئی چال نہیں۔
AI is choosing…|کمپیوٹر چن رہا ہے…
Tap a glowing token to move.|چلنے کے لیے چمکتی گوٹی پر ٹیپ کریں۔
brought a token out!|نے گوٹی باہر نکالی!
got a token home!|کی گوٹی گھر پہنچ گئی!
captured|نے
's token! ⚔️|کی گوٹی مار دی! ⚔️
— Red starts! ⚔️|— لال سے شروع! ⚔️
Red|لال
Green|سبز
Blue|نیلا
Yellow|پیلا
Red (first)|لال (پہلے)
Welcome to Ludo Stars.|لوڈو اسٹارز میں خوش آمدید۔
Pick a mode to start playing.|کھیلنے کے لیے موڈ چنیں۔
Move all 4 of your tokens from base around the board and into the home triangle before your opponent.|اپنی چاروں گوٹیاں مخالف سے پہلے بورڈ کا چکر لگا کر گھر پہنچائیں۔
Tap the dice to roll. Roll a 6 to bring a token out of base. Tap a glowing token to move it.|ڈائس پر ٹیپ کریں۔ گوٹی باہر نکالنے کے لیے 6 چاہیے۔ چلانے کے لیے چمکتی گوٹی پر ٹیپ کریں۔
Capture|گوٹی مارنا
Land on an opponent's token to send it back to their base. Safe squares (marked ★) protect tokens.|مخالف کی گوٹی پر پہنچیں تو وہ واپس چلی جاتی ہے۔ محفوظ خانوں (★) پر گوٹی نہیں مرتی۔
This browser could not save your login. Clear this site's data in the browser settings, then try again.|یہ براؤزر آپ کا لاگ اِن محفوظ نہیں کر سکا۔ براؤزر کی ترتیبات میں اس سائٹ کا ڈیٹا صاف کریں، پھر کوشش کریں۔
Insufficient AX balance|AX بیلنس کم ہے
Friend request sent|دوستی کی درخواست بھیج دی گئی
Friend request accepted|دوستی کی درخواست قبول ہو گئی
Order placed|آرڈر دے دیا گیا
Already logged in|پہلے سے لاگ اِن ہیں
All fields are required|تمام خانے بھریں
Registration successful|اکاؤنٹ بن گیا
Invalid credentials|لاگ اِن کی معلومات درست نہیں
Login successful|لاگ اِن ہو گیا
Insufficient balance|بیلنس کم ہے
Minimum withdrawal is 1 coin|کم از کم 1 کوائن نکلوایا جا سکتا ہے
Wager must be a number|شرط نمبر میں ہونی چاہیے
Game started|گیم شروع ہو گیا
Something went wrong. Try again.|کچھ غلط ہو گیا۔ دوبارہ کوشش کریں۔
Something went wrong|کچھ غلط ہو گیا
Enter your email or username.|اپنی ای میل یا یوزر نیم لکھیں۔
Enter your password.|اپنا پاس ورڈ لکھیں۔
Logging in…|لاگ اِن ہو رہا ہے…
Opening your dashboard…|آپ کا ڈیش بورڈ کھل رہا ہے…
Choose a username between 3 and 30 characters.|3 سے 30 حروف کا یوزر نیم چنیں۔
Enter a valid email address.|درست ای میل لکھیں۔
Accept the terms to create your account.|اکاؤنٹ بنانے کے لیے شرائط قبول کریں۔
Creating account…|اکاؤنٹ بن رہا ہے…
Account created|اکاؤنٹ بن گیا
Setting up your AX wallet…|آپ کا AX والیٹ تیار ہو رہا ہے…
Google did not share your email with ArenaX. Try again and choose Continue.|Google نے آپ کی ای میل ArenaX کو نہیں دی۔ دوبارہ کوشش کریں اور Continue چنیں۔
Google could not finish signing you in. Try again.|Google سے لاگ اِن مکمل نہیں ہو سکا۔ دوبارہ کوشش کریں۔
Signing you in…|لاگ اِن ہو رہا ہے…
No ArenaX account uses this Gmail yet.|اس Gmail سے ابھی کوئی ArenaX اکاؤنٹ نہیں۔
first.|پہلے۔
Google sign-in failed. Try again.|Google لاگ اِن نہیں ہو سکا۔ دوبارہ کوشش کریں۔
Your browser blocked the Google window. Allow pop-ups for this site (icon at the right end of the address bar), then try again.|براؤزر نے Google کی ونڈو روک دی۔ اس سائٹ کے لیے پاپ اپ کی اجازت دیں (ایڈریس بار کے دائیں سرے کا آئیکن)، پھر کوشش کریں۔
Your browser blocked the Google window. Choose your account in the Google box on this page. No box? Allow pop-ups for this site, then try again.|براؤزر نے Google کی ونڈو روک دی۔ اسی صفحے پر Google کے باکس میں اپنا اکاؤنٹ چنیں۔ باکس نہیں؟ اس سائٹ کے لیے پاپ اپ کی اجازت دیں، پھر کوشش کریں۔
The Google window closed before you were signed in. Try again.|لاگ اِن سے پہلے Google کی ونڈو بند ہو گئی۔ دوبارہ کوشش کریں۔
Google could not open. Try again, or log in with email.|Google نہیں کھل سکا۔ دوبارہ کوشش کریں، یا ای میل سے لاگ اِن کریں۔
Opening Google…|Google کھل رہا ہے…
Google sign-in is blocked in this browser. Turn off your ad blocker for this site, or log in with email.|اس براؤزر میں Google لاگ اِن بند ہے۔ اس سائٹ کے لیے ایڈ بلاکر بند کریں، یا ای میل سے لاگ اِن کریں۔
Google is ready now. Click the button once more.|Google اب تیار ہے۔ بٹن ایک بار پھر دبائیں۔
Sending AX|AX بھیجا جا رہا ہے
to|بنام
Signing transaction…|ٹرانزیکشن پر دستخط ہو رہے ہیں…
Sending to AX network…|AX نیٹ ورک پر بھیجا جا رہا ہے…
Confirming on AX blockchain…|AX بلاک چین پر تصدیق ہو رہی ہے…
Transfer done on AX blockchain|AX بلاک چین پر ٹرانسفر مکمل
London|لندن
Sydney|سڈنی
Las Vegas|لاس ویگاس
Tokyo|ٹوکیو
Shanghai|شنگھائی
Paris|پیرس
Dubai|دبئی
Monaco|موناکو
Murree|مری
Peshawar|پشاور
Faisalabad|فیصل آباد
Islamabad|اسلام آباد
Lahore|لاہور
Karachi|کراچی
Istanbul|استنبول
Goa|گوا
Kathmandu|کھٹمنڈو
Jaipur|جے پور
Delhi|دہلی
Mumbai|ممبئی
Kuala Lumpur|کوالالمپور
Singapore|سنگاپور
Doha|دوحہ
Havana|ہوانا
Reykjavik|ریکیاوک
Prague|پراگ
Vienna|ویانا
Berlin|برلن
Budapest|بوڈاپسٹ
New York|نیویارک
Moscow|ماسکو
Marrakesh|مراکش
Cairo|قاہرہ
Athens|ایتھنز
Rome|روم (اٹلی)
Madrid|میڈرڈ
Amsterdam|ایمسٹرڈیم
San Francisco|سان فرانسسکو
Edinburgh|ایڈنبرا
Helsinki|ہیلسنکی
Oslo|اوسلو
Montreal|مونٹریال
Toronto|ٹورنٹو
Stockholm|اسٹاک ہوم
Seoul|سیول
Los Angeles|لاس اینجلس
Hong Kong|ہانگ کانگ
Pool hall|پول ہال
Ludo house|لوڈو ہاؤس
Carrom club|کیرم کلب
Chess hall|شطرنج ہال
Checkers den|چیکرز ڈین
Glow rink|گلو رِنک
Friendly|دوستانہ
Private table|پرائیویٹ ٹیبل
Choose your table|اپنی ٹیبل چنیں
Choose your city|اپنا شہر چنیں
Entry|انٹری
Entry fee|انٹری فیس
Play for fun, nothing to lose|مزے کے لیے کھیلیں، ہارنے کو کچھ نہیں
Free|مفت
Prize|انعام
Winner gets|جیتنے والے کو ملے گا
Bragging rights|جیت کا فخر
Find opponent, free|مخالف ڈھونڈیں، مفت
Play for free|مفت کھیلیں
Play full screen on iPhone|iPhone پر پوری اسکرین پر کھیلیں
Safari always keeps its bars on screen. The ArenaX app icon opens without them.|Safari اپنی پٹیاں ہمیشہ دکھاتا ہے۔ ArenaX کا ایپ آئیکن ان کے بغیر کھلتا ہے۔
Tap Share|دبائیں: شیئر
in Safari. If you can't see it, tap|(Safari میں)۔ نظر نہ آئے تو دبائیں
Choose|چنیں:
, then|، پھر
Open|کھولیں
from your home screen and log in once.|اپنی ہوم اسکرین سے، اور ایک بار لاگ اِن کریں۔
Got it|سمجھ گئے
Want full screen?|پوری اسکرین چاہیے؟
Add ArenaX to your home screen. It takes 10 seconds.|ArenaX کو ہوم اسکرین پر لگائیں۔ صرف 10 سیکنڈ لگتے ہیں۔
Show me|دکھائیں
Full screen|پوری اسکرین
Fullscreen|پوری اسکرین
Exit full screen|پوری اسکرین سے نکلیں
ArenaX Game|ArenaX گیم
Compete head-to-head. The winner takes the pot (wager × 2). Minimum wager|آمنے سامنے مقابلہ کریں۔ جیتنے والا پوری رقم (شرط × 2) لیتا ہے۔ کم از کم شرط
, maximum|، زیادہ سے زیادہ
Open match menu|میچ مینو کھولیں
Match menu|میچ مینو
Close match menu|میچ مینو بند کریں
Pause game|گیم روکیں
Sound|آواز
Rules|اصول
Invite|بلائیں
Invite friend|دوست کو بلائیں
Exit game|گیم سے نکلیں
Exit to lobby|لابی میں جائیں
TIME|وقت
PLAY VS AI · STEP 3 OF 3|کمپیوٹر سے کھیلیں · مرحلہ 3 از 3
Wager confirmed. Now pick the opponent that matches your skill.|شرط طے ہو گئی۔ اب اپنی مہارت کے مطابق مخالف چنیں۔
Relaxed practice|آرام دہ مشق
Balanced challenge|متوازن مقابلہ
Sharper decisions|تیز فیصلے
Change city|شہر بدلیں
Wallet Not Loaded|والیٹ لوڈ نہیں ہوا
Please make sure you are logged in and app.js is loaded.|براہ کرم دوبارہ لاگ اِن کر کے کوشش کریں۔
Paused|رکا ہوا ہے
Take a break. Press resume when you're ready.|تھوڑا آرام کریں۔ تیار ہوں تو جاری رکھیں دبائیں۔
Share this room link so your friend can join the same wager.|یہ لنک دوست کو بھیجیں تاکہ وہ اسی شرط پر شامل ہو سکے۔
Copied to clipboard!|کاپی ہو گیا!
Leave Game?|گیم چھوڑ دیں؟
Your current wager will be forfeited if you exit now.|ابھی نکلے تو آپ کی شرط ضائع ہو جائے گی۔
Stay|رکیں
New balance|نیا بیلنس
Live table · Ranked|لائیو ٹیبل · رینکڈ
FINAL RACK|آخری ریک
8 Ball Pool cue strike demo|8 بال پول شاٹ کی جھلک
Contact. Control. Finish.|نشانہ۔ کنٹرول۔ جیت۔
Live board · Classic|لائیو بورڈ · کلاسک
RACE TO HOME|گھر کی دوڑ
ROLLING|ڈائس پھینک رہے ہیں
3 TOKENS HOME|3 گوٹیاں گھر میں
Ludo token and dice demo|لوڈو گوٹی اور ڈائس کی جھلک
Roll six. Enter the race.|چھ پھینکیں۔ دوڑ میں آئیں۔
Ranked strategy · Live|رینکڈ حکمت عملی · لائیو
YOUR MOVE|آپ کی چال
Chess move and capture demo|شطرنج کی چال کی جھلک
See the line before it opens.|راستہ کھلنے سے پہلے دیکھ لیں۔
Neon arena · Live|نیون میدان · لائیو
SUDDEN DEATH|فیصلہ کن لمحہ
ATTACKING|حملہ
DEFENDING|دفاع
Glow Hockey rally demo|گلو ہاکی کی جھلک
React fast. Own the angle.|تیزی دکھائیں۔ زاویہ سنبھالیں۔
Precision board · Live|درستگی کا بورڈ · لائیو
BREAK SHOT|بریک شاٹ
AIM LOCKED|نشانہ تیار
QUEEN COVER|کوئین کور
Carrom break shot demo|کیرم بریک شاٹ کی جھلک
Break the cluster. Cover the queen.|گوٹیاں بکھیریں۔ کوئین کور کریں۔
Tactical arena · Live|چالوں کا میدان · لائیو
KING HUNT|بادشاہ کا شکار
FORCED JUMP|لازمی چھلانگ
2 KINGS|2 بادشاہ
Checkers jump demo|چیکرز چھلانگ کی جھلک
Jump. Capture. Crown the king.|چھلانگ۔ مار۔ بادشاہ بنائیں۔
Win against a real player|اصلی پلیئر سے جیتیں
Play a real player|اصلی پلیئر سے کھیلیں
Beat the AI|کمپیوٹر کو ہرائیں
Play the AI|کمپیوٹر سے کھیلیں
Every AX you buy in the market|مارکیٹ سے خریدا ہوا ہر AX
Complete a market trade|مارکیٹ کا سودا مکمل کریں
Add a friend|دوست بنائیں
Chat message|چیٹ پیغام
Matchmaking failed|مخالف نہیں ڈھونڈا جا سکا
Could not reach the server. Check your connection and try again.|سرور سے رابطہ نہیں ہو سکا۔ انٹرنیٹ دیکھ کر دوبارہ کوشش کریں۔
Opponent found|مخالف مل گیا
Nobody here yet. Keep waiting, or try a city that shows players waiting.|ابھی یہاں کوئی نہیں۔ انتظار کریں، یا وہ شہر چنیں جہاں پلیئرز انتظار میں ہیں۔
Friendly match|دوستانہ میچ
Finding your opponent|آپ کا مخالف ڈھونڈا جا رہا ہے
Choose a city|شہر چنیں
I'm ready|میں تیار ہوں
Rematch?|دوبارہ میچ؟
Want to play again?|دوبارہ کھیلنا ہے؟
No thanks|نہیں شکریہ
Join rematch|دوبارہ میچ میں آئیں
Waiting for your opponent to join|مخالف کے آنے کا انتظار
your opponent|آپ کے مخالف
Opponent is disconnected — waiting…|مخالف کا رابطہ ٹوٹ گیا، انتظار جاری ہے…
Match ended in a draw.|میچ برابر رہا۔
Match drawn.|میچ برابر رہا۔
You won the match!|آپ میچ جیت گئے!
You win the match!|آپ میچ جیت گئے!
Opponent forfeited. You win!|مخالف نے میچ چھوڑ دیا۔ آپ جیت گئے!
Opponent left the room|مخالف روم چھوڑ گیا
Your opponent left the table|آپ کا مخالف ٹیبل چھوڑ گیا
An error occurred|کچھ غلط ہو گیا
Not ready yet|ابھی تیار نہیں
Searching|تلاش جاری
Rematch room created. Waiting for opponent...|دوبارہ میچ کا روم بن گیا۔ مخالف کا انتظار…
Could not join rematch room|دوبارہ میچ کے روم میں نہیں جا سکے
Failed to join rematch room|دوبارہ میچ کے روم میں نہیں جا سکے
Room not found|روم نہیں ملا
Awaiting payment|ادائیگی کا انتظار
Payment sent|ادائیگی بھیج دی گئی
Completed|مکمل
Cancelled|منسوخ
In appeal|اپیل جاری
The seller asked me to pay outside the agreed method|بیچنے والے نے طے شدہ طریقے سے ہٹ کر ادائیگی مانگی
The buyer sent a fake or edited receipt|خریدار نے جعلی یا بدلی ہوئی رسید بھیجی
The buyer never sent the payment|خریدار نے ادائیگی بھیجی ہی نہیں
The other trader is abusive or threatening|دوسرا ٹریڈر بدتمیزی کر رہا یا دھمکی دے رہا ہے
Something else|کچھ اور
Sent. Receipt attached|بھیج دیا۔ رسید ساتھ ہے
Account details:|اکاؤنٹ کی تفصیل:
Payment received, releasing now|ادائیگی مل گئی، AX جاری کر رہے ہیں
Copied|کاپی ہو گیا
Attach an image|تصویر لگائیں
Image must be under 5 MB|تصویر 5 MB سے چھوٹی ہو
Marked as paid. The seller has been notified.|ادائیگی درج ہو گئی۔ بیچنے والے کو اطلاع دے دی گئی۔
Only release after|تب ہی جاری کریں جب
Cancel this order?|یہ آرڈر منسوخ کریں؟
Only cancel if you have|صرف تب منسوخ کریں جب آپ نے ادائیگی
not|نہ
paid. The AX goes back to the seller and the ad returns to the market.|کی ہو۔ AX بیچنے والے کو واپس چلا جاتا ہے اور اشتہار مارکیٹ میں واپس آ جاتا ہے۔
Cancel order|آرڈر منسوخ کریں
Order cancelled|آرڈر منسوخ ہو گیا
System|سسٹم
The buyer marked the payment as sent. Check your account before releasing.|خریدار نے ادائیگی بھیجنے کا بتایا ہے۔ جاری کرنے سے پہلے اپنا اکاؤنٹ دیکھیں۔
You marked the payment as sent. The seller has been notified.|آپ نے ادائیگی درج کر دی۔ بیچنے والے کو اطلاع دے دی گئی۔
Loading market…|مارکیٹ لوڈ ہو رہی ہے…
Peer-to-peer, escrow protected|پلیئر سے پلیئر، ایسکرو کی حفاظت میں
Post ad|اشتہار لگائیں
Best buy price|بہترین قیمت
Best sell price|بیچنے کی بہترین قیمت
Live ads|لائیو اشتہار
Practice mode.|مشق موڈ۔
Sample traders only. Nothing you do here moves AX or money.|صرف نمونے کے ٹریڈرز۔ یہاں کوئی AX یا رقم نہیں ہلتی۔
Orders|آرڈر
My ads|میرے اشتہار
New trader|نیا ٹریڈر
no appeals|کوئی اپیل نہیں
Verified trader|تصدیق شدہ ٹریڈر
Amount|مقدار
Refresh|تازہ کریں
All payments|تمام ادائیگیاں
Advertiser|ٹریڈر
Price|قیمت
Available / Limits|دستیاب / حد
Payment|ادائیگی
Escrow protected.|ایسکرو کی حفاظت۔
The seller's AX is locked the moment an order opens and only released when they confirm your payment.|آرڈر کھلتے ہی بیچنے والے کا AX بند ہو جاتا ہے اور صرف ادائیگی کی تصدیق پر جاری ہوتا ہے۔
Private trade chat.|نجی ٹریڈ چیٹ۔
Only you and the other trader can read it. Keep all talk on ArenaX.|اسے صرف آپ اور دوسرا ٹریڈر پڑھ سکتے ہیں۔ ساری بات ArenaX پر ہی کریں۔
Appeals freeze escrow.|اپیل پر ایسکرو رک جاتا ہے۔
If something goes wrong, file an appeal and support reviews the chat.|کچھ غلط ہو تو اپیل کریں، سپورٹ چیٹ کا جائزہ لے گی۔
on buy|خریدنے پر
on sell|بیچنے پر
No ads match|کوئی اشتہار نہیں ملا
Try a different amount or payment method, or post your own ad.|کوئی اور مقدار یا ادائیگی کا طریقہ آزمائیں، یا اپنا اشتہار لگائیں۔
Available|دستیاب
Limit|حد
Practice listings|مشق کے اشتہار
Practice|مشق
In progress|جاری
No orders here|یہاں کوئی آرڈر نہیں
Orders you open from the market show up here until they finish.|مارکیٹ سے کھولے گئے آرڈر مکمل ہونے تک یہاں نظر آئیں گے۔
Nothing yet.|ابھی کچھ نہیں۔
Total|کل
Sign in to post ads|اشتہار لگانے کے لیے لاگ اِن کریں
Your trading session could not be opened. Reload the page or log in again.|آپ کا ٹریڈنگ سیشن نہیں کھل سکا۔ صفحہ دوبارہ لوڈ کریں یا پھر سے لاگ اِن کریں۔
Ads you post appear in the market until they fill or you close them.|آپ کے اشتہار پورے ہونے یا بند کرنے تک مارکیٹ میں رہتے ہیں۔
New ad|نیا اشتہار
Close ad|اشتہار بند کریں
Selling|بیچ رہے ہیں
Buying|خرید رہے ہیں
Selling AX|AX بیچ رہے ہیں
Buying AX|AX خرید رہے ہیں
No ads yet|ابھی کوئی اشتہار نہیں
Post an ad to buy or sell AX at your own price.|اپنی قیمت پر AX خریدنے یا بیچنے کا اشتہار لگائیں۔
Close this ad?|یہ اشتہار بند کریں؟
It leaves the market and any AX still locked in it returns to your balance. Orders already open are not affected.|یہ مارکیٹ سے ہٹ جائے گا اور اس میں بند AX آپ کے بیلنس میں واپس آ جائے گا۔ پہلے سے کھلے آرڈر پر اثر نہیں ہو گا۔
Ad closed. Escrow returned.|اشتہار بند ہو گیا۔ ایسکرو واپس مل گیا۔
Pay the seller|بیچنے والے کو ادائیگی کریں
, then tap “I've paid”.|، پھر “میں نے ادائیگی کر دی” دبائیں۔
Waiting for the buyer to pay|خریدار کی ادائیگی کا انتظار
The buyer has|خریدار کے پاس
The buyer says they have paid|خریدار کہتا ہے کہ اس نے ادائیگی کر دی
Order completed|آرڈر مکمل
Escrow was returned. No AX moved.|ایسکرو واپس ہو گیا۔ کوئی AX منتقل نہیں ہوا۔
Order in appeal|آرڈر پر اپیل جاری ہے
Escrow is frozen while support reviews the chat and receipts.|سپورٹ کے جائزے تک ایسکرو رکا رہے گا۔
Order number|آرڈر نمبر
Order chat|آرڈر چیٹ
Back to order|آرڈر پر واپس
Quantity|مقدار
Fee|فیس
Payment method|ادائیگی کا طریقہ
Created|بنایا گیا
Private order chat|نجی آرڈر چیٹ
Practice order with a sample trader. No AX or money moves.|نمونے کے ٹریڈر کے ساتھ مشق کا آرڈر۔ کوئی AX یا رقم نہیں ہلتی۔
Buyer pays|خریدار کی ادائیگی
Tap “I've paid”|“میں نے ادائیگی کر دی” دبائیں
Confirm payment|ادائیگی کی تصدیق
Receive AX|AX وصول کریں
You pay|آپ ادا کریں گے
You receive|آپ کو ملے گا
Seller|بیچنے والا
Buyer|خریدار
Before you pay|ادائیگی سے پہلے
Pay only to the account the seller shares in this order chat.|صرف اسی اکاؤنٹ میں رقم بھیجیں جو بیچنے والا اس چیٹ میں دے۔
Send from an account in your own name. Do not write “AX” or “crypto” in the payment note.|اپنے نام کے اکاؤنٹ سے بھیجیں۔ ادائیگی کے نوٹ میں “AX” یا “crypto” نہ لکھیں۔
Don't tap “I've paid” until the transfer has actually gone through.|جب تک رقم واقعی نہ چلی جائے “میں نے ادائیگی کر دی” نہ دبائیں۔
Open your banking app and confirm the money has arrived. Screenshots can be faked.|اپنی بینکنگ ایپ کھول کر دیکھیں کہ رقم آ گئی ہے۔ اسکرین شاٹ جعلی ہو سکتے ہیں۔
Check that the sender name matches the buyer.|دیکھیں کہ بھیجنے والے کا نام خریدار سے ملتا ہے۔
Payment receipt|ادائیگی کی رسید
Loading…|لوڈ ہو رہا ہے…
Loading|لوڈ ہو رہا ہے
I've paid, notify seller|میں نے ادائیگی کر دی، بیچنے والے کو بتائیں
Appeal|اپیل
Attach image|تصویر لگائیں
Write a message…|پیغام لکھیں…
This order is closed. The chat is kept for 90 days.|یہ آرڈر بند ہے۔ چیٹ 90 دن تک محفوظ رہے گی۔
Receipt unavailable|رسید دستیاب نہیں
Loading image…|تصویر لوڈ ہو رہی ہے…
Say hello and agree on the payment details here.|سلام کریں اور ادائیگی کی تفصیل یہاں طے کریں۔
Attachment|منسلک فائل
Image unavailable|تصویر دستیاب نہیں
Pay within|ادائیگی کا وقت
I want to pay|میں ادا کرنا چاہتا/چاہتی ہوں
I will receive|مجھے ملے گا
I will sell|میں بیچوں گا/گی
Trader's terms|ٹریڈر کی شرائط
Opening order…|آرڈر کھل رہا ہے…
Your trading session is not open. Reload the page and try again.|آپ کا ٹریڈنگ سیشن کھلا نہیں۔ صفحہ دوبارہ لوڈ کر کے کوشش کریں۔
e.g. Pay from your own account only. No third-party payments.|جیسے: صرف اپنے اکاؤنٹ سے ادائیگی کریں۔ کسی اور کے اکاؤنٹ سے نہیں۔
I want to buy AX|میں AX خریدنا چاہتا/چاہتی ہوں
I want to sell AX|میں AX بیچنا چاہتا/چاہتی ہوں
Price per AX|فی AX قیمت
Total amount|کل مقدار
Max|سب
Min per order|فی آرڈر کم از کم
Max per order|فی آرڈر زیادہ سے زیادہ
Payment methods|ادائیگی کے طریقے
(pick up to 3)|(3 تک چنیں)
Terms|شرائط
Post an ad|اشتہار لگائیں
Set your price and limits. Other players trade against it.|اپنی قیمت اور حد رکھیں۔ دوسرے پلیئرز اس پر سودا کریں گے۔
Nothing is locked now. Sellers lock their AX when they take your ad.|ابھی کچھ بند نہیں ہوا۔ بیچنے والے آپ کا اشتہار لیتے وقت اپنا AX بند کریں گے۔
You sell up to|آپ زیادہ سے زیادہ بیچیں گے
You buy up to|آپ زیادہ سے زیادہ خریدیں گے
for|کے بدلے
You sell|آپ بیچیں گے
You buy|آپ خریدیں گے
Pick up to 3 payment methods|ادائیگی کے 3 تک طریقے چنیں
Enter the total amount of AX.|AX کی کل مقدار لکھیں۔
Pick at least one payment method.|کم از کم ایک ادائیگی کا طریقہ چنیں۔
Posting…|لگایا جا رہا ہے…
Ad posted. It is live in the market.|اشتہار لگ گیا۔ یہ مارکیٹ میں لائیو ہے۔
Transaction ID, time, account used: anything that helps support check it.|ٹرانزیکشن ID، وقت، استعمال شدہ اکاؤنٹ: جو بھی سپورٹ کی مدد کرے۔
Before you appeal|اپیل سے پہلے
Try the chat first. Most problems are a slow bank transfer. False appeals can get your account restricted.|پہلے چیٹ میں بات کریں۔ اکثر مسئلہ سست بینک ٹرانسفر کا ہوتا ہے۔ جھوٹی اپیل پر اکاؤنٹ محدود ہو سکتا ہے۔
What happened?|کیا ہوا؟
Details|تفصیل
Evidence|ثبوت
Submit appeal|اپیل بھیجیں
Appeal this order|اس آرڈر پر اپیل کریں
Escrow is frozen until support has reviewed it.|سپورٹ کے جائزے تک ایسکرو رکا رہے گا۔
Appeal submitted. Escrow is frozen while support reviews the order.|اپیل بھیج دی گئی۔ سپورٹ کے جائزے تک ایسکرو رکا رہے گا۔
Appeal submitted. Escrow is frozen pending review.|اپیل بھیج دی گئی۔ جائزے تک ایسکرو رکا رہے گا۔
Go back|واپس جائیں
Attach the receipt screenshot (recommended)|رسید کا اسکرین شاٹ لگائیں (بہتر ہے)
Marking an order paid without paying can get your account banned.|ادائیگی کیے بغیر ادا شدہ کہنے پر اکاؤنٹ بند ہو سکتا ہے۔
Not yet|ابھی نہیں
Yes, I've paid|جی ہاں، ادائیگی کر دی
Only continue if you sent|تب ہی آگے بڑھیں جب آپ نے
Add ArenaX to your iPhone|ArenaX کو اپنے iPhone پر لگائیں
Tap the Share button in Safari.|Safari میں Share کا بٹن دبائیں۔
Choose Add to Home Screen.|Add to Home Screen چنیں۔
Tap Add. ArenaX opens full screen from your home screen.|Add دبائیں۔ ArenaX ہوم اسکرین سے پوری اسکرین پر کھلے گا۔
Install ArenaX on Android|Android پر ArenaX انسٹال کریں
Open the browser menu, the three dots at the top.|براؤزر کا مینو کھولیں، اوپر والے تین نقطے۔
Tap Install app or Add to Home screen.|Install app یا Add to Home screen دبائیں۔
Confirm with Install.|Install دبا کر تصدیق کریں۔
Install ArenaX on this computer|اس کمپیوٹر پر ArenaX انسٹال کریں
Open this site in Chrome or Edge.|یہ سائٹ Chrome یا Edge میں کھولیں۔
Click the install icon at the right end of the address bar.|ایڈریس بار کے دائیں سرے پر انسٹال کا آئیکن دبائیں۔
Ready failed|تیار نہیں ہو سکا
Action failed|کام نہیں ہو سکا
End match failed|میچ ختم نہیں ہو سکا
Rematch failed|دوبارہ میچ نہیں ہو سکا
Your AX balance|آپ کا AX بیلنس
AX is the arena currency. 1 AX = ₨10. You use it to enter matches, and winnings land here.|AX میدان کی کرنسی ہے۔ 1 AX = ₨10۔ اسی سے میچ کھیلتے ہیں، اور جیتی ہوئی رقم یہیں آتی ہے۔
Buy AX from other players with JazzCash, Easypaisa or bank transfer. The seller's AX sits in escrow until you pay.|JazzCash، Easypaisa یا بینک ٹرانسفر سے دوسرے پلیئرز سے AX خریدیں۔ آپ کی ادائیگی تک بیچنے والے کا AX ایسکرو میں رہتا ہے۔
See your balance, send AX to a friend by UID and request withdrawals.|اپنا بیلنس دیکھیں، UID سے دوست کو AX بھیجیں، اور رقم نکلوانے کی درخواست دیں۔
Talk to the whole arena, find opponents and add friends.|سب سے بات کریں، مخالف ڈھونڈیں اور دوست بنائیں۔
Trade updates, friend requests and rewards show up here.|ٹریڈ کی خبریں، دوستی کی درخواستیں اور انعام یہاں نظر آتے ہیں۔
Your account is ready. Take a 30-second tour, then get your first AX and jump into a match.|آپ کا اکاؤنٹ تیار ہے۔ 30 سیکنڈ کا ٹور لیں، پھر اپنا پہلا AX لیں اور میچ کھیلیں۔
Tour|ٹور
Skip|چھوڑیں
Start tour|ٹور شروع کریں
First step: get some AX|پہلا قدم: کچھ AX لیں
Matches cost AX to enter. Buy your first AX from a trader in the P2P Market, then head to Games.|میچ کھیلنے کے لیے AX لگتا ہے۔ P2P مارکیٹ کے ٹریڈر سے اپنا پہلا AX خریدیں، پھر گیمز میں جائیں۔
Later|بعد میں
Go to P2P Market|P2P مارکیٹ میں جائیں
Skip tour|ٹور چھوڑیں
Finish|مکمل
Next|آگے
0 for friendly match|دوستانہ میچ کے لیے 0
e.g. ABC123|جیسے ABC123
Play with friends|دوستوں کے ساتھ کھیلیں
Game|گیم
Wager (AX)|شرط (AX)
Room code copied!|روم کوڈ کاپی ہو گیا!
Invite a friend?|دوست کو بلائیں؟
Failed to create room|روم نہیں بن سکا
Joined room!|روم میں آ گئے!
Failed to join room|روم میں شامل نہیں ہو سکے
No online friends to invite|بلانے کے لیے کوئی دوست آن لائن نہیں
Their move is on the way.|ان کی چال آ رہی ہے۔
You — White|آپ — سفید
Opponent — White|مخالف — سفید
Opponent — Black|مخالف — سیاہ
You — Black|آپ — سیاہ
Press Start Game to begin|شروع کرنے کے لیے گیم شروع کریں دبائیں
Stalemate|اسٹیل میٹ، برابر
Scratch! Cue ball pocketed|فاؤل! کیو بال پاکٹ ہو گئی
Scratch!|فاؤل!
No ball was hit!|کوئی بال نہیں لگی!
The 1-ball must be hit first on the break!|بریک پر پہلے 1 نمبر بال لگنی چاہیے!
Illegal break — four object balls must reach a rail!|غلط بریک، چار بالز کو کنارے تک پہنچنا چاہیے!
Hit the wrong ball first!|پہلے غلط بال لگی!
The 8-ball must be hit first!|پہلے 8 بال لگنی چاہیے!
Hit the 8-ball first!|پہلے 8 بال لگ گئی!
No cushion, no pocket!|نہ کنارہ لگا، نہ پاکٹ ہوئی!
8-ball sunk! You win!|8 بال پاکٹ! آپ جیت گئے!
Scratch on the 8-ball — you lose!|8 بال پر فاؤل، آپ ہار گئے!
8-ball pocketed too early — you lose!|8 بال وقت سے پہلے پاکٹ ہو گئی، آپ ہار گئے!
Solids|سادہ
Stripes|دھاری دار
Opponent's Turn|مخالف کی باری
AI's Turn|کمپیوٹر کی باری
You cleared the table — victory!|آپ نے ٹیبل صاف کر دی، جیت گئے!
The AI won this round.|یہ راؤنڈ کمپیوٹر جیت گیا۔
AI won this round!|یہ راؤنڈ کمپیوٹر جیت گیا!
Opponent wins the match.|مخالف میچ جیت گیا۔
Player 2 wins the match.|پلیئر 2 میچ جیت گیا۔
Player 2 wins!|پلیئر 2 جیت گیا!
Congratulations! You won the game!|مبارک ہو! آپ گیم جیت گئے!
Error updating balance.|بیلنس اپ ڈیٹ نہیں ہو سکا۔
Better luck next time!|اگلی بار قسمت ساتھ دے گی!
Playing in practice mode. Login to win coins!|مشق موڈ میں کھیل رہے ہیں۔ کوائن جیتنے کے لیے لاگ اِن کریں!
Striker pocketed — foul! No points.|اسٹرائیکر پاکٹ، فاؤل! کوئی پوائنٹ نہیں۔
No coins pocketed — turn passes.|کوئی گوٹی پاکٹ نہیں ہوئی، باری بدل گئی۔
Queen pocketed — cover it with a coin to keep it.|کوئین پاکٹ ہوئی، رکھنے کے لیے ایک گوٹی سے کور کریں۔
Queen pocketed without cover — it returns to the center.|کوئین کور کے بغیر پاکٹ ہوئی، واپس درمیان میں آئے گی۔
Turn continues.|باری جاری ہے۔
AI Wins|کمپیوٹر جیت گیا
Player 1 Wins!|پلیئر 1 جیت گیا!
Last pot:|آخری پاکٹ:
Player 1 Turn|پلیئر 1 کی باری
Player 2 Turn|پلیئر 2 کی باری
Queen Covered|کوئین کور ہو گئی
Cover the Queen!|کوئین کور کریں!
Queen Pocketed|کوئین پاکٹ ہوئی
AI is deciding its next move...|کمپیوٹر اگلی چال سوچ رہا ہے…
Shot in progress...|شاٹ جاری ہے…
Striker pocketed! Foul — opponent gains +10|اسٹرائیکر پاکٹ! فاؤل، مخالف کو +10
Miss! Turn switches.|نشانہ خطا! باری بدل گئی۔
Queen pocketed and covered! +20.|کوئین پاکٹ اور کور! +20۔
Queen pocketed without cover! Queen returns.|کوئین کور نہیں ہوئی! واپس آئے گی۔
Queen covered! +20.|کوئین کور ہو گئی! +20۔
No scoring shot. Turn switches.|کوئی پوائنٹ نہیں۔ باری بدل گئی۔
AXLITE pool is not initialized. Apply the latest Supabase migration.|AXLITE پول ابھی تیار نہیں۔
Unable to load the AXLITE pool.|AXLITE پول لوڈ نہیں ہو سکا۔
Invalid farming event.|یہ انعام درست نہیں۔
AXLITE farming is temporarily unavailable.|AXLITE فارمنگ عارضی طور پر بند ہے۔
Unable to record this farming event.|یہ انعام درج نہیں ہو سکا۔
Username must be at least 3 characters.|یوزر نیم کم از کم 3 حروف کا ہو۔
Password must be at least 4 characters.|پاس ورڈ کم از کم 4 حروف کا ہو۔
Username already taken.|یہ یوزر نیم پہلے سے لیا جا چکا ہے۔
Username is already taken|یہ یوزر نیم پہلے سے لیا جا چکا ہے
Username and password are required.|یوزر نیم اور پاس ورڈ ضروری ہیں۔
Invalid username or password.|یوزر نیم یا پاس ورڈ غلط ہے۔
Invalid email/username or password|ای میل/یوزر نیم یا پاس ورڈ غلط ہے
User not found.|یہ صارف نہیں ملا۔
Username must be 3-30 characters|یوزر نیم 3 سے 30 حروف کا ہو
Password must be at least 6 characters|پاس ورڈ کم از کم 6 حروف کا ہو
Password is required|پاس ورڈ ضروری ہے
Reaction added|ردعمل شامل ہو گیا
Failed to fetch chat|چیٹ لوڈ نہیں ہو سکی
Failed to add reaction|ردعمل شامل نہیں ہو سکا
Failed to send message|پیغام نہیں جا سکا
Already friends|پہلے سے دوست ہیں
You are now friends|اب آپ دوست ہیں
Player blocked|پلیئر بلاک ہو گیا
User blocked|پلیئر بلاک ہو گیا
Invalid UID|UID درست نہیں
Cannot add yourself as friend|آپ خود کو دوست نہیں بنا سکتے
Friend request already sent|دوستی کی درخواست پہلے ہی بھیجی جا چکی ہے
Cannot add this user|اس پلیئر کو شامل نہیں کیا جا سکتا
Failed to send friend request|دوستی کی درخواست نہیں جا سکی
Friend request not found|دوستی کی درخواست نہیں ملی
Failed to accept friend request|دوستی کی درخواست قبول نہیں ہو سکی
Failed to decline friend request|دوستی کی درخواست رد نہیں ہو سکی
Failed to list friends|دوستوں کی فہرست لوڈ نہیں ہو سکی
Failed to list friend requests|درخواستیں لوڈ نہیں ہو سکیں
Failed to block user|پلیئر بلاک نہیں ہو سکا
Failed to remove friend|دوستی ختم نہیں ہو سکی
Wager must be between 5 and 1000 AX coins|شرط 5 سے 1000 AX کے درمیان ہو
Order placed and matched|آرڈر لگ گیا اور مل گیا
Failed to fetch orders|آرڈر لوڈ نہیں ہو سکے
Invalid amount or price|مقدار یا قیمت درست نہیں
Failed to create order|آرڈر نہیں بن سکا
Order not found|آرڈر نہیں ملا
Order already filled|یہ آرڈر پورا ہو چکا ہے
Failed to cancel order|آرڈر منسوخ نہیں ہو سکا
Failed to fetch trades|ٹریڈز لوڈ نہیں ہو سکیں
Unknown game.|نامعلوم گیم۔
Invalid wager amount.|شرط کی مقدار درست نہیں۔
Invalid game mode.|گیم موڈ درست نہیں۔
Insufficient AX Token balance! Deposit PKR to continue.|AX بیلنس کم ہے! جاری رکھنے کے لیے AX خریدیں۔
Match not found.|میچ نہیں ملا۔
Match already settled.|میچ کا فیصلہ ہو چکا ہے۔
Failed to join queue|قطار میں شامل نہیں ہو سکے
Left queue|قطار چھوڑ دی
Failed to leave queue|قطار نہیں چھوڑی جا سکی
Failed to read tables|ٹیبلز لوڈ نہیں ہو سکیں
Matched!|مخالف مل گیا!
Failed to check status|صورتحال معلوم نہیں ہو سکی
Failed to load profile|پروفائل لوڈ نہیں ہو سکی
Send the picture as a JPG, PNG or WebP image|تصویر JPG، PNG یا WebP میں بھیجیں
Picture is too large|تصویر بہت بڑی ہے
Could not save the picture|تصویر محفوظ نہیں ہو سکی
Could not remove the picture|تصویر ہٹائی نہیں جا سکی
Unknown language|نامعلوم زبان
Could not save the language|زبان محفوظ نہیں ہو سکی
Could not record the match|میچ درج نہیں ہو سکا
Your current password is not right.|آپ کا موجودہ پاس ورڈ غلط ہے۔
Could not change the password|پاس ورڈ نہیں بدلا جا سکا
Failed to generate unique room code|روم کوڈ نہیں بن سکا
Room not found or already started|روم نہیں ملا یا پہلے شروع ہو چکا ہے
Only room creator can start game|صرف روم بنانے والا گیم شروع کر سکتا ہے
Room already started|روم پہلے ہی شروع ہو چکا ہے
Insufficient balance for wager|شرط کے لیے بیلنس کم ہے
Opponent not found|مخالف نہیں ملا
Opponent has insufficient balance|مخالف کا بیلنس کم ہے
Failed to start game|گیم شروع نہیں ہو سکا
Failed to list rooms|روم لوڈ نہیں ہو سکے
Invalid UID or amount|UID یا مقدار درست نہیں
Cannot send to yourself|آپ خود کو نہیں بھیج سکتے
Transfer completed|ٹرانسفر مکمل
Failed to send tokens|AX نہیں بھیجا جا سکا
Failed to fetch transfer history|ٹرانسفر کا ریکارڈ لوڈ نہیں ہو سکا
Invalid amount|مقدار درست نہیں
Invalid USDT address (TRC-20 required)|USDT ایڈریس درست نہیں (TRC-20 چاہیے)
Withdrawal request submitted. USDT will be sent to your address within 24 hours.|نکلوانے کی درخواست بھیج دی گئی۔ USDT 24 گھنٹے میں آپ کے ایڈریس پر آ جائے گا۔
Failed to process withdrawal|رقم نہیں نکلوائی جا سکی
Failed to fetch history|ریکارڈ لوڈ نہیں ہو سکا
Minimum withdrawal amount is 10 AX Tokens (Rs. 100 PKR).|کم از کم 10 AX (100 روپے) نکلوائے جا سکتے ہیں۔
Insufficient AX Token balance for this withdrawal!|نکلوانے کے لیے AX بیلنس کم ہے!
Invalid payment method|ادائیگی کا طریقہ درست نہیں
Account number is required|اکاؤنٹ نمبر ضروری ہے
Validation failed|معلومات درست نہیں
Validation Error|معلومات درست نہیں
Server Error|سرور کا مسئلہ
Email address is already registered|یہ ای میل پہلے سے رجسٹرڈ ہے
Email is already registered|یہ ای میل پہلے سے رجسٹرڈ ہے
Phone number is already registered|یہ فون نمبر پہلے سے رجسٹرڈ ہے
Email or username is required|ای میل یا یوزر نیم ضروری ہے
Account has been deactivated|یہ اکاؤنٹ بند کر دیا گیا ہے
Profile updated successfully|پروفائل اپ ڈیٹ ہو گئی
Google sign-in is not set up yet.|Google لاگ اِن ابھی تیار نہیں۔
Missing Google credential.|Google کی معلومات نہیں ملیں۔
Google could not confirm this account. Try again.|Google اس اکاؤنٹ کی تصدیق نہیں کر سکا۔ دوبارہ کوشش کریں۔
No ArenaX account uses this Gmail yet. Sign up with Google first.|اس Gmail سے ابھی کوئی ArenaX اکاؤنٹ نہیں۔ پہلے Google سے سائن اپ کریں۔
Could not open a trading session|ٹریڈنگ سیشن نہیں کھل سکا
Not authorized — no token provided|آپ لاگ اِن نہیں ہیں
just now|ابھی ابھی
You need the internet to play.|کھیلنے کے لیے انٹرنیٹ چاہیے۔
Your AXLITE|آپ کے AXLITE
Free miner|مفت مائنر
In your miner|آپ کے مائنر میں
Collect|جمع کریں
Your miner is full and has stopped. Collect to start it again.|آپ کا مائنر بھر کر رک گیا ہے۔ دوبارہ چلانے کے لیے جمع کریں۔
All 10B AXLITE have been mined.|تمام 10B AXLITE نکالے جا چکے ہیں۔
Cloud mining|کلاؤڈ مائننگ
Pro|پرو
Active|چل رہا ہے
Upgrade|اپ گریڈ کریں
Start|شروع کریں
Start a streak|سلسلہ شروع کریں
Come back tomorrow|کل دوبارہ آئیں
Play 3 games|3 گیمز کھیلیں
Win a match|ایک میچ جیتیں
Collect from your miner|اپنے مائنر سے جمع کریں
Win 10 matches|10 میچ جیتیں
Check in on 5 days|5 دن حاضری لگائیں
Invite a friend|ایک دوست کو بلائیں
This week|اس ہفتے
Invite friends|دوستوں کو بلائیں
Share|شیئر کریں
Did a friend invite you?|کیا آپ کو کسی دوست نے بلایا ہے؟
Use code|کوڈ لگائیں
Community pool|کمیونٹی پول
Mined by everyone|سب نے مل کر نکالے
Left to mine|باقی
There will only ever be 10B AXLITE. It has no cash value today: you can't sell it, send it or withdraw it.|کل AXLITE ہمیشہ 10B ہی رہیں گے۔ آج اس کی کوئی نقد قیمت نہیں: آپ اسے بیچ، بھیج یا نکلوا نہیں سکتے۔
Mining speed|مائننگ کی رفتار
Runs until|کب تک چلے گا
Paid once. It does not renew by itself, and it can't be refunded. AXLITE has no cash value today, so buy this for faster mining, not as an investment.|ایک بار ادائیگی۔ یہ خود سے دوبارہ شروع نہیں ہوتا اور رقم واپس نہیں ہوتی۔ آج AXLITE کی کوئی نقد قیمت نہیں، اس لیے اسے تیز مائننگ کے لیے خریدیں، سرمایہ کاری کے لیے نہیں۔
The airdrop could not load.|ایئر ڈراپ لوڈ نہیں ہو سکا۔
Starting your miner|آپ کا مائنر شروع ہو رہا ہے
Something went wrong. Try again.|کچھ غلط ہو گیا۔ دوبارہ کوشش کریں۔
Code copied|کوڈ کاپی ہو گیا
Invite link copied|دعوت کا لنک کاپی ہو گیا
A code looks like AX123ABC|کوڈ AX123ABC جیسا ہوتا ہے
Your miner was just emptied. Come back in a few minutes.|آپ کا مائنر ابھی خالی ہوا ہے۔ چند منٹ بعد آئیں۔
Nothing new to collect.|جمع کرنے کے لیے کچھ نیا نہیں۔
This reward was already claimed|یہ انعام پہلے ہی لیا جا چکا ہے
You already used an invite code|آپ پہلے ہی دعوت کا کوڈ لگا چکے ہیں
Invite codes only work in your first 7 days|دعوت کا کوڈ صرف پہلے 7 دن کام کرتا ہے
No player has this code|یہ کوڈ کسی کھلاڑی کا نہیں
You cannot use your own code|آپ اپنا کوڈ نہیں لگا سکتے
You invited this player|اس کھلاڑی کو آپ نے بلایا ہے
Not enough AX|AX کافی نہیں
The price changed. Check it and try again.|قیمت بدل گئی ہے۔ دیکھ کر دوبارہ کوشش کریں۔
Your balance just changed. Try again.|آپ کا بیلنس ابھی بدلا ہے۔ دوبارہ کوشش کریں۔
The pool is almost empty, so plans are closed|پول تقریباً خالی ہے، اس لیے پلان بند ہیں
The airdrop is temporarily unavailable. Try again in a minute.|ایئر ڈراپ عارضی طور پر بند ہے۔ ایک منٹ بعد کوشش کریں۔
Start mining|مائننگ شروع کریں
Start mining free|مفت مائننگ شروع کریں
Your plans|آپ کے پلان
1 plan running|1 پلان چل رہا ہے
Spark|اسپارک
Mini|منی
Titan|ٹائٹن
Airdrop games|ایئر ڈراپ گیمز
Small games that pay AXLITE. New ones are on the way.|چھوٹی گیمز جو AXLITE دیتی ہیں۔ نئی گیمز جلد آ رہی ہیں۔
Tap Rush|ٹیپ رش
Coin Catch|کوائن کیچ
Gem Hunt|جیم ہنٹ
Rocket Run|راکٹ رن
Tap fast before time runs out|وقت ختم ہونے سے پہلے تیز ٹیپ کریں
Catch falling coins|گرتے سکے پکڑیں
Find the hidden gems|چھپے ہیرے ڈھونڈیں
Fly as far as you can|جتنا دور ہو سکے اڑیں
Coming soon|جلد آ رہا ہے
Lucky box|لکی باکس
Opened|کھل گیا
Mini challenges|چھوٹے چیلنج
Play 2 online matches|2 آن لائن میچ کھیلیں
Play 3 different games|3 مختلف گیمز کھیلیں
Finish all of today's challenges|آج کے تمام چیلنج پورے کریں
Play 20 games|20 گیمز کھیلیں
Friends joined|دوست شامل ہوئے
AXLITE earned|AXLITE کمائے
Top miners|سب سے آگے مائنر
Your free miner is full. Your plans keep mining.|آپ کا مفت مائنر بھر گیا ہے۔ آپ کے پلان چلتے رہیں گے۔
Time|مدت
Mine AXLITE, finish challenges and invite friends.|AXLITE نکالیں، چیلنج پورے کریں اور دوستوں کو بلائیں۔
You already opened today's box|آپ آج کا باکس کھول چکے ہیں
Unknown challenge|یہ چیلنج نہیں ملا
This challenge is not finished yet|یہ چیلنج ابھی پورا نہیں ہوا
You already run the most plans allowed. Wait for one to end.|آپ زیادہ سے زیادہ پلان چلا رہے ہیں۔ ایک کے ختم ہونے کا انتظار کریں۔
Every account gets a free miner. Collect a few times a day, finish challenges and invite friends to mine more.|ہر اکاؤنٹ کو مفت مائنر ملتا ہے۔ دن میں چند بار جمع کریں، چیلنج پورے کریں اور دوستوں کو بلا کر زیادہ نکالیں۔
Free miner: up to 480 AXLITE a day|مفت مائنر: روزانہ 480 AXLITE تک
TOTAL SUPPLY|کل سپلائی
AXLITE, and never more|AXLITE، اس سے زیادہ کبھی نہیں
Roll again!|دوبارہ پھینکیں!
Thinking…|سوچ رہا ہے…
Rolling…|ڈائس پھینک رہے ہیں…
Three sixes, turn lost!|تین چھکے، باری گئی!
No move|کوئی چال نہیں
Choosing…|چن رہے ہیں…
Pick a token|گوٹی چنیں
Roll, race and knock them out!|ڈائس پھینکیں، دوڑیں اور گوٹیاں ماریں!
Easy, medium or hard.|آسان، درمیانہ یا مشکل۔
SIX!|چھکا!
HOME!|گھر!
KNOCKED OUT!|گوٹی ماری!
OUCH!|اوہ!
NICE!|زبردست!
DOUBLE!|ڈبل!
TRIPLE!|ٹرپل!
UNREAL!|کمال!
FOUL!|فاؤل!
QUEEN!|کوئین!
KING!|بادشاہ!
CHECK!|شہ!
CHECKMATE!|شہ مات!
CASTLE!|قلعہ بندی!
SMASH!|دھماکا!
On board|بورڈ پر
Taken|لے لی گئی
Pocketed|پاکٹ ہو گئی
Cover it now!|ابھی کور کریں!
How to shoot|شاٹ کیسے لگائیں
left|باقی
Playing|کھیل رہے ہیں
Move the striker|اسٹرائیکر ہلائیں
Slide the bar to move the striker. Pull back on the board to aim, let go to shoot.|اسٹرائیکر ہلانے کے لیے پٹی سلائیڈ کریں۔ نشانے کے لیے بورڈ پر پیچھے کھینچیں، شاٹ کے لیے چھوڑ دیں۔
Slide to move, pull back on the board to shoot|ہلانے کے لیے سلائیڈ کریں، شاٹ کے لیے بورڈ پر پیچھے کھینچیں
Let go here to cancel|منسوخ کرنے کے لیے یہاں چھوڑیں
Coins are moving|گوٹیاں چل رہی ہیں
Arena AI is aiming|Arena AI نشانہ لگا رہا ہے
Please wait|انتظار کریں
Slide the bar, or use the arrow keys, to move the striker.|اسٹرائیکر ہلانے کے لیے پٹی سلائیڈ کریں یا تیر والے بٹن دبائیں۔
Hold the mouse on the board and pull back. The white line shows the path, the gold arrow shows where the coin goes.|بورڈ پر ماؤس دبا کر پیچھے کھینچیں۔ سفید لکیر راستہ دکھاتی ہے اور سنہری تیر بتاتا ہے کہ گوٹی کہاں جائے گی۔
Pull further for more power, then let go. Go back to the start to cancel.|زیادہ طاقت کے لیے اور کھینچیں، پھر چھوڑ دیں۔ منسوخ کرنے کے لیے شروع کی جگہ واپس لائیں۔
First to 200 points wins. White coins give 20, black coins 10. Pocket a coin and you shoot again.|جو پہلے 200 پوائنٹ بنائے وہ جیتے گا۔ سفید گوٹی کے 20 اور کالی کے 10 پوائنٹ۔ گوٹی پاکٹ کریں تو دوبارہ شاٹ ملتا ہے۔
Slide the bar under the board to move the striker. Then pull back anywhere on the board to aim: the longer the pull, the harder the shot. Let go to shoot, or bring your finger back to cancel. On a computer the left and right arrow keys move the striker too.|اسٹرائیکر ہلانے کے لیے بورڈ کے نیچے والی پٹی سلائیڈ کریں۔ پھر نشانے کے لیے بورڈ پر کہیں بھی پیچھے کھینچیں: جتنا زیادہ کھینچیں گے شاٹ اتنا تیز ہوگا۔ شاٹ کے لیے چھوڑ دیں، یا منسوخ کرنے کے لیے انگلی واپس لائیں۔ کمپیوٹر پر دائیں اور بائیں تیر والے بٹن بھی اسٹرائیکر ہلاتے ہیں۔
The red queen gives 50 points, but you must pocket another coin in the same shot or the next one to keep it.|لال کوئین کے 50 پوائنٹ ہیں، مگر رکھنے کے لیے اسی یا اگلے شاٹ میں ایک اور گوٹی پاکٹ کرنا ضروری ہے۔
Queen not covered — it goes back to the center.|کوئین کور نہیں ہوئی، واپس درمیان میں جائے گی۔
Queen pocketed! Pocket any coin now to keep it.|کوئین پاکٹ ہو گئی! رکھنے کے لیے اب کوئی بھی گوٹی پاکٹ کریں۔
Getting your table ready…|آپ کی ٹیبل تیار ہو رہی ہے…
Your balance is changing right now. Try again.|آپ کا بیلنس ابھی بدل رہا ہے۔ دوبارہ کوشش کریں۔
Could not reach your wallet. Try again.|آپ کے والیٹ تک رسائی نہیں ہوئی۔ دوبارہ کوشش کریں۔
Choose a table between 5 and 1000 AX|5 سے 1000 AX کے درمیان ٹیبل چنیں
No connection. Your AX was not touched. Try again.|انٹرنیٹ نہیں ہے۔ آپ کے AX محفوظ ہیں۔ دوبارہ کوشش کریں۔
That was a stripe. You play solids, so the turn passes.|یہ دھاری والی گیند تھی۔ آپ سادہ گیندیں کھیل رہے ہیں، اس لیے باری بدل گئی۔
That was a solid. You play stripes, so the turn passes.|یہ سادہ گیند تھی۔ آپ دھاری والی گیندیں کھیل رہے ہیں، اس لیے باری بدل گئی۔
Stripe potted by the solids player. Turn passes.|سادہ گیندوں والے نے دھاری والی گیند ڈال دی۔ باری بدل گئی۔
Solid potted by the stripes player. Turn passes.|دھاری والی گیندوں والے نے سادہ گیند ڈال دی۔ باری بدل گئی۔
8-ball on the break — it goes back on its spot.|بریک پر 8 نمبر گیند گری، واپس اپنی جگہ رکھی جائے گی۔
Ball in hand — drag the cue ball, release to place|گیند آپ کے ہاتھ میں: سفید گیند گھسیٹیں، رکھنے کے لیے چھوڑ دیں
cue ball potted|سفید گیند پاکٹ ہو گئی
weak break, four balls must reach a rail|کمزور بریک، چار گیندیں کنارے تک پہنچنی چاہئیں
the 8-ball was hit first|پہلے 8 نمبر گیند لگی
a stripe was hit first|پہلے دھاری والی گیند لگی
a solid was hit first|پہلے سادہ گیند لگی
the 8-ball must be hit first now|اب پہلے 8 نمبر گیند لگنی چاہیے
no ball reached a rail|کوئی گیند کنارے تک نہیں پہنچی
Money|رقم
Yesterday|کل
AX sent|AX بھیجے
Sent you AX|آپ کو AX بھیجے
Keep playing to climb higher|کھیلتے رہیں اور آگے بڑھیں
Wants to be your friend|آپ سے دوستی کرنا چاہتے ہیں
Accepted your friend request|آپ کی دوستی کی درخواست قبول کر لی
New activity will show up here.|نئی سرگرمی یہاں نظر آئے گی۔
`;
  const text = {};
  for (const l of LINES.split('\n')) { const i = l.indexOf('|'); if (i > 0) text[l.slice(0, i)] = l.slice(i + 1); }

  const AX = '([\\d,.]+[KMB]?)';
  const patterns = [
    [/^Level (\d+) reached$/, 'لیول $1 مکمل'],
    [/^Foul: (.+)\. You get ball in hand\.$/, 'فاؤل: @1۔ سفید گیند آپ کے ہاتھ میں۔'],
    [/^Foul: (.+)\. (.+) gets ball in hand\.$/, 'فاؤل: @1۔ سفید گیند $2 کے ہاتھ میں۔'],
    [/^Power (\d+)%$/, 'طاقت $1%'],
    [/^(\d+) pts$/, '$1 پوائنٹ'],
    [/^\+(\d+) points\.$/, '+$1 پوائنٹ۔'],
    [/^\+(\d+) points\. Queen covered! \+(\d+)\.$/, '+$1 پوائنٹ۔ کوئین کور ہو گئی! +$2۔'],
    [/^\+(\d+) points\. Queen pocketed! Pocket any coin now to keep it\.$/, '+$1 پوائنٹ۔ کوئین پاکٹ! رکھنے کے لیے اب کوئی گوٹی پاکٹ کریں۔'],
    [/^(.+) is aiming$/, '$1 نشانہ لگا رہے ہیں'],
    [/^You can win (\d+) more AX from the AI today\. Pick a smaller table, or play online with no limit\.$/, 'آج آپ AI سے مزید $1 AX جیت سکتے ہیں۔ چھوٹی ٹیبل چنیں، یا آن لائن بغیر حد کے کھیلیں۔'],
    [/^You reached today.s limit of (\d+) AX won from the AI\. Play online with no limit\.$/, 'آج AI سے $1 AX جیتنے کی حد پوری ہو گئی۔ آن لائن بغیر حد کے کھیلیں۔'],
    [/^\+?([\d,.]+) per hour$/, '$1 فی گھنٹہ'],
    [/^([\d,]+) AXLITE per hour$/, '$1 AXLITE فی گھنٹہ'],
    [/^(\d+)h (\d+)m$/, '$1 گھنٹے $2 منٹ'],
    [/^(\d+)m$/, '$1 منٹ'],
    [/^(\d+) plans running$/, '$1 پلان چل رہے ہیں'],
    [/^1 AX mines ([\d,]+) AXLITE\. You can run several plans at once, and they keep mining even when your free miner is full\.$/, '1 AX سے $1 AXLITE نکلتے ہیں۔ آپ ایک ساتھ کئی پلان چلا سکتے ہیں، اور مفت مائنر بھر جانے پر بھی یہ چلتے رہتے ہیں۔'],
    [/^([\d,]+) of ([\d,]+) AXLITE$/, '$2 میں سے $1 AXLITE'],
    [/^You won ([\d,]+) AXLITE today$/, 'آپ نے آج $1 AXLITE جیتے'],
    [/^You won ([\d,]+) AXLITE$/, 'آپ نے $1 AXLITE جیتے'],
    [/^Win ([\d,]+) to ([\d,]+) AXLITE, free every day$/, 'روزانہ مفت $1 سے $2 AXLITE جیتیں'],
    [/^Game of the day: (.+)$/, 'آج کی گیم: @1'],
    [/^You both get ([\d,]+) AXLITE, and you earn (\d+)% of everything your friend mines\. Your friend loses nothing\.$/, 'آپ دونوں کو $1 AXLITE ملتے ہیں، اور دوست جتنا نکالے اس کا $2% آپ کو بھی ملتا ہے۔ دوست کا کچھ نہیں کٹتا۔'],
    [/^You are #([\d,]+)$/, 'آپ کا نمبر $1'],
    [/^(Spark|Mini|Bronze|Silver|Gold|Platinum|Diamond|Titan) plan$/, '@1 پلان'],
    [/^(Spark|Mini|Bronze|Silver|Gold|Platinum|Diamond|Titan) plan is running$/, '@1 پلان چل رہا ہے'],
    [/^Free miner full in (.+)$/, 'مفت مائنر بھرنے میں @1 باقی'],
    [/^Full in (.+)$/, 'بھرنے میں @1 باقی'],
    [/^Collect in (.+)$/, '@1 میں جمع کریں'],
    [/^New in (.+)$/, '@1 میں نئے'],
    [/^(\d+ days|\d+h \d+m|\d+m) left$/, '@1 باقی'],
    [/^(\d+) days? in a row$/, 'لگاتار $1 دن'],
    [/^Check in for ([\d,]+) AXLITE$/, 'حاضری لگائیں، $1 AXLITE لیں'],
    [/^(\d+) joined$/, '$1 شامل ہوئے'],
    [/^([\d.]+)% mined$/, '$1% نکالے گئے'],
    [/^Pay ([\d,]+) AX$/, '$1 AX ادا کریں'],
    [/^\+([\d,]+) AXLITE collected$/, '$1 AXLITE جمع ہو گئے'],
    [/^Invite bonus: \+([\d,]+) AXLITE$/, 'دعوت کا بونس: $1 AXLITE'],
    [/^Level (\d+)$/i, 'لیول $1'],
    [/^Lv\.? ?(\d+)$/i, 'لیول $1'],
    [/^([\d,]+) XP to level (\d+)$/, 'لیول $2 تک $1 XP باقی'],
    [/^(.+) rank unlocks at level (\d+)$/, '@1 رینک لیول $2 پر کھلے گا'],
    [/^([\d,]+) XP earned$/, '$1 XP کمائے'],
    [/^You reached level (\d+)\.$/, 'آپ لیول $1 پر پہنچ گئے۔'],
    [/^(\d+) live$/i, '$1 لائیو'],
    [/^(\d+) waiting$/, '$1 انتظار میں'],
    [/^(\d+)s ago$/, '$1 سیکنڈ پہلے'],
    [/^(\d+)m ago$/, '$1 منٹ پہلے'],
    [/^(\d+)h ago$/, '$1 گھنٹے پہلے'],
    [/^(\d+)d ago$/, '$1 دن پہلے'],
    [/^(\d+) min$/, '$1 منٹ'],
    [/^(\d+) days?$/, '$1 دن'],
    [/^(\d+) ?\/ ?7 days$/, '$1 / 7 دن'],
    [/^Day (\d+)$/, 'دن $1'],
    [/^([\d.]+)% complete$/, '$1% مکمل'],
    [/^([\d,]+) AXLITE remaining$/i, '$1 AXLITE باقی'],
    [/^(.+) Farmer$/, '@1 فارمر'],
    [/^Farm (.+) for (.+)$/, '@2 کے لیے $1 جمع کریں'],
    [/^([\d,]+) AXLITE \/ win$/, '$1 AXLITE فی جیت'],
    [/^([\d.]+x?) ?(airdrop )?multiplier$/i, '$1 گنا'],
    [/^([\d,]+) claims in the last hour$/, 'پچھلے گھنٹے میں $1 کلیم'],
    [/^of ([\d,]+) allocated$/, 'کل $1 میں سے'],
    [/^Notifications, (\d+) unread$/, 'اطلاعات، $1 نئی'],
    [/^(\d+) new$/, '$1 نئی'],
    [/^(\d+) new messages?$/, '$1 نئے پیغام'],
    [/^(\d+) unread$/, '$1 نئے'],
    [/^Chat, (\d+) unread$/, 'چیٹ، $1 نئے'],
    [/^Resets in (\d+)h$/, '$1 گھنٹے میں نیا ہو گا'],
    [/^now$/, 'ابھی'],
    [/^Locked (.+?)\. Winner takes (.+?)!$/, '$1 لگ گئے۔ جیتنے والے کو $2 ملیں گے!'],
    [/^You vs (.+) \((.+)\)$/, 'آپ بمقابلہ $1 (@2)'],
    [/^VS COMPUTER · (.+)$/i, 'بمقابلہ کمپیوٹر · @1'],
    [/^No (.+) notifications right now\.$/, 'ابھی کوئی اطلاع نہیں۔'],
    [/^No notifications right now\.$/, 'ابھی کوئی اطلاع نہیں۔'],
    [/^Wait until (.+) accepts your friend request\.$/, '$1 کے درخواست قبول کرنے کا انتظار کریں۔'],
    [/^You can chat once (.+) accepts your friend request$/, '$1 کے درخواست قبول کرنے کے بعد آپ بات کر سکیں گے'],
    [/^([\d,.]+) AX Sent!$/, '$1 AX بھیج دیے گئے!'],
    [/^Sent ([\d,.]+) AX to (.+)$/, '$2 کو $1 AX بھیجے'],
    [/^(💰 )?Received ([\d,.]+) AX from (\d+) friends!$/, '💰 $3 دوستوں سے $2 AX ملے!'],
    [/^(💰 )?Received ([\d,.]+) AX from (.+?)!?$/, '$3 سے $2 AX ملے'],
    [/^Received ([\d,.]+) AX coins$/, '$1 AX ملے'],
    [/^You received ([\d,.]+) AX from (.+)\.$/, 'آپ کو $2 سے $1 AX ملے۔'],
    [/^(✅ )?You and (.+) are now friends$/, '✅ آپ اور $2 اب دوست ہیں'],
    [/^(📨 )?Friend request sent to (.+)$/, '📨 $2 کو دوستی کی درخواست بھیج دی گئی'],
    [/^(✅ )?(.+) added as friend!$/, '✅ $2 اب آپ کے دوست ہیں!'],
    [/^Accepted friend request from (.+)$/, '$1 کی درخواست قبول کی'],
    [/^(.+) sent you a friend request\. Open Friends to accept\.$/, '$1 نے دوستی کی درخواست بھیجی۔ قبول کرنے کے لیے دوست کا صفحہ کھولیں۔'],
    [/^(👥 )?Friend request from (.+) — check the bell 🔔$/, '👥 $2 کی دوستی کی درخواست، گھنٹی دیکھیں 🔔'],
    [/^(.+) accepted your friend request! You can now chat and send AX\.$/, '$1 نے آپ کی درخواست قبول کر لی! اب آپ بات کر سکتے اور AX بھیج سکتے ہیں۔'],
    [/^(🎉 )?(.+) accepted your friend request!?$/, '$2 نے آپ کی دوستی کی درخواست قبول کر لی'],
    [/^(🏆 )?Wager: ([\d,]+) AX each$/, '🏆 شرط: ہر ایک $2 AX'],
    [/^(🏆 )?Wager: (.+)$/, 'شرط: $2'],
    [/^([\d,]+) AX each$/, 'ہر ایک $1 AX'],
  [/^Room code: ?(.+)$/i, 'روم کوڈ: $1'],
    [/^(🎮 )?Launching (.+)…$/, '🎮 @2 شروع ہو رہا ہے…'],
    [/^(\d+) games played so far$/, 'اب تک $1 گیمز کھیلے'],
    [/^(\d+) wins recorded in your profile$/, 'آپ کی پروفائل میں $1 جیت'],
    [/^Current wallet balance: (.+)$/, 'والیٹ کا موجودہ بیلنس: $1'],
    [/^Synced with your account · (.+)$/, 'آپ کے اکاؤنٹ سے ہم آہنگ · $1'],
    [/^Not synced: (.+)$/, 'ہم آہنگ نہیں: @1'],
    [/^Message (.+)…$/, '$1 کو پیغام لکھیں…'],
    [/^Message (.+)$/, '$1 کو پیغام'],
    [/^(💬 )?(.+) sent you a message$/, '💬 $2 نے آپ کو پیغام بھیجا'],
    [/^Opening (.+)$/, '@1 کھل رہا ہے'],
    [/^(Sell|Buy) marketplace ready$/, 'مارکیٹ تیار ہے'],
    [/^(Sell|Buy) Offer Created$/, 'پیشکش بن گئی'],
    [/^(\d+) orders?$/, '$1 آرڈر'],
    [/^([\d,]+) orders?$/, '$1 آرڈر'],
    [/^Code copied: (.+)$/, 'کوڈ کاپی ہو گیا: $1'],
    [/^Code: (.+)$/, 'کوڈ: $1'],
    [/^Final: (.+)$/, 'آخری اسکور: $1'],
    [/^Final score: (.+?)( — (.+) wins\.)?$/i, (m, t) => 'آخری اسکور: ' + m[1] + (m[3] ? ' — ' + t(m[3]) + ' جیت گیا۔' : '')],
    [/^Final score — (.+) vs (.+) \(target (\d+)\)$/, 'آخری اسکور: $1 بمقابلہ $2 (ہدف $3)'],
    [/^Last pot: (.+)$/, 'آخری پاکٹ: $1'],
    [/^(\d+) pieces left$/, '$1 گوٹیاں باقی'],
    [/^(\d+)\/4 tokens home$/, '$1/4 گوٹیاں گھر میں'],
    [/^Your turn(?: — roll!)?$/i, m => /roll/.test(m[0]) ? 'آپ کی باری، ڈائس پھینکیں!' : 'آپ کی باری'],
    [/^(.+?)['’]s turn — roll!$/, '@1 کی باری، ڈائس پھینکیں!'],
    [/^(.+?)['’]s turn$/i, '@1 کی باری'],
    [/^(.+?) turn — roll!$/, '@1 باری، ڈائس پھینکیں!'],
    [/^(.+) — roll the dice$/, '@1، ڈائس پھینکیں'],
    [/^Rolled (\d)(.*)$/, '$1 آیا$2'],
    [/^— you are (Dark|Light)\. Dark moves first\.$/, '— آپ @1 ہیں۔ پہلی چال گہرے رنگ کی۔'],
    [/^— you are (.+)\.$/, '— آپ @1 ہیں۔'],
    [/^moved (with a capture)?\.?$/, m => m[1] ? 'نے چال چلی اور گوٹی ماری۔' : 'نے چال چلی۔'],
    [/^(Dark|Light|White|Black|You|AI|Player \d|.+) to move( • Check)?$/, (m, t) => t(m[1]) + ' کی چال' + (m[2] ? ' • شہ' : '')],
    [/^Your move \((.+)\)$/, 'آپ کی چال (@1)'],
    [/^Waiting — (.+) to move$/, 'انتظار، @1 کی چال'],
    [/^(White|Black) is checkmated$/, '@1 کو مات ہو گئی'],
    [/^Mode: (.+)$/, 'موڈ: @1'],
    [/^vs AI \((.+)\)$/, 'کمپیوٹر کے خلاف (@1)'],
    [/^AI \((.+)\)$/, 'کمپیوٹر (@1)'],
    [/^Checkers (victory|defeat) — (.+) won$/, 'چیکرز: @2 جیت گئے'],
    [/^Ludo vs (.+) — (.+) won$/, 'لوڈو بمقابلہ @1: @2 جیت گئے'],
    [/^Ball (\d+) pocketed!$/, 'بال $1 پاکٹ ہو گئی!'],
    [/^\+([\d,]+) points\.(.*)$/, (m, t) => '+' + m[1] + ' پوائنٹ۔ ' + t(m[2].trim())],
    [/^Queen covered! \+(\d+)\.$/, 'کوئین کور ہو گئی! +$1۔'],
    [/^\+([\d,]+) Coins Won!(.*)$/, '+$1 کوائن جیتے!$2'],
    [/^([\d,]+) coins?$/, '$1 کوائن'],
    [/^Time foul! (Player \d|.+) ran out of time\.$/, 'وقت کا فاؤل! @1 کا وقت ختم ہو گیا۔'],
    [/^(.+) ran out of time!$/, '$1 کا وقت ختم ہو گیا!'],
    [/^Game started! Entry fee: (\d+) coins?$/, 'گیم شروع! انٹری فیس: $1 کوائن'],
    [/^(Topspin|Backspin|Center ball)? ?· (Right|Left)$/, (m, t) => (m[1] ? t(m[1]) + ' · ' : '') + (m[2] === 'Right' ? 'دائیں' : 'بائیں')],
    [/^entry ([\d,]+) AX, win ([\d,]+) AX$/, 'انٹری $1 AX، جیت $2 AX'],
    [/^(.+), entry ([\d,]+) AX, win ([\d,]+) AX$/, '@1، انٹری $2 AX، جیت $3 AX'],
    [/^Get ([\d,]+) more AX$/, 'مزید $1 AX لیں'],
    [/^(Find opponent|Play) in (.+) · ([\d,]+) AX$/, (m, t) => t(m[2]) + (m[1] === 'Play' ? ' میں کھیلیں' : ' میں مخالف ڈھونڈیں') + ' · ' + m[3] + ' AX'],
    [/^(Find opponent|Play) in (.+)$/, (m, t) => t(m[2]) + (m[1] === 'Play' ? ' میں کھیلیں' : ' میں مخالف ڈھونڈیں')],
    [/^Winner gets ([\d,]+) AX$/, 'جیتنے والے کو $1 AX ملیں گے'],
    [/^(.+) joined your table$/, '$1 آپ کی ٹیبل پر آ گئے'],
    [/^(.+) is at the table$/, '$1 ٹیبل پر ہیں'],
    [/^(.+) is ready$/, '$1 تیار ہیں'],
    [/^Waiting for (.+)$/, '@1 کا انتظار'],
    [/^Opponent disconnected — waiting up to (\d+)s for them to return…$/, 'مخالف کا رابطہ ٹوٹ گیا، $1 سیکنڈ تک واپسی کا انتظار…'],
    [/^(.+) wants a rematch!$/, '@1 دوبارہ کھیلنا چاہتے ہیں!'],
    [/^Could not connect to room: (.+)$/, 'روم سے رابطہ نہیں ہو سکا: @1'],
    [/^(.+) wins the match[.!]$/, '@1 نے میچ جیت لیا۔'],
    [/^(.+) wins[.!]$/i, '@1 جیت گئے!'],
    [/^Wager refunded: (.+)$/, 'شرط واپس: $1'],
    [/^New balance: (.+)$/i, 'نیا بیلنس: $1'],
    [/^Your balance: (.+)$/i, 'آپ کا بیلنس: $1'],
    [/^Entry fee: (.+)$/i, 'انٹری فیس: $1'],
    [/^Transaction (.+)$/, 'ٹرانزیکشن $1'],
    [/^Request failed \((\d+)\)$/, 'درخواست ناکام ($1)'],
    [/^(Bought|Withdrew) ([\d,.]+) AX$/, (m) => m[2] + (m[1] === 'Bought' ? ' AX خریدے' : ' AX نکلوائے')],
    [/^Minimum wager is (\d+) AX coins$/, 'کم از کم شرط $1 AX ہے'],
    [/^Maximum wager is (\d+) AX coins$/, 'زیادہ سے زیادہ شرط $1 AX ہے'],
    [/^Matched with (.+)!$/, '$1 سے میچ مل گیا!'],
    [/^Waiting for opponent\.\.\. \(position (\d+) in queue\)$/, 'مخالف کا انتظار… (قطار میں نمبر $1)'],
    [/^Welcome to ArenaX, (.+)$/, 'ArenaX میں خوش آمدید، $1'],
    [/^Welcome to ArenaX Global Chat!.*$/, 'ArenaX گلوبل چیٹ میں خوش آمدید! 🔥'],
    [/^(\d+) of (\d+)$/, '$2 میں سے $1'],
    // P2P market
    [/^([\d,.]+) in escrow$/, '$1 ایسکرو میں'],
    [/^(\d+) appeals?$/, '$1 اپیل'],
    [/^(Buy|Sell) ([\d,.]+) AX$/, (m) => m[2] + (m[1] === 'Buy' ? ' AX خریدیں' : ' AX بیچیں')],
    [/^Release ([\d,.]+) AX$/, '$1 AX جاری کریں'],
    [/^Transfer (.+) within$/, '$1 بھیجیں، باقی وقت:'],
    [/^to send (.+)\. Your AX is locked in escrow\.$/, 'ہیں کہ $1 بھیجے۔ آپ کا AX ایسکرو میں محفوظ ہے۔'],
    [/^([\d,.]+) AX has been added to your balance\.$/, '$1 AX آپ کے بیلنس میں آ گئے۔'],
    [/^is in your (.+) account\. A screenshot is not proof of payment\. This cannot be undone\.$/, 'آپ کے @1 اکاؤنٹ میں آ جائے۔ اسکرین شاٹ ادائیگی کا ثبوت نہیں۔ یہ عمل واپس نہیں ہو سکتا۔'],
    [/^via (.+)\.$/, 'بذریعہ @1 بھیج دیے ہوں۔'],
    [/^at (.+) each\.$/, '(فی AX $1)۔'],
    [/^Balance: (.+) AX\. It moves into escrow when the order opens\.$/, 'بیلنس: $1 AX۔ آرڈر کھلتے ہی ایسکرو میں چلا جائے گا۔'],
    [/^Balance: (.+)$/, 'بیلنس: $1'],
    [/^Market reference: (.+) · AX is pegged near (.+)\.$/, 'مارکیٹ کی قیمت: $1 · AX تقریباً $2 پر ہے۔'],
    [/^(.+) copied$/, '@1 کاپی ہو گیا'],
    [/^(.+) Order complete\. \(Practice order: no AX or money moved\.\)$/, 'آرڈر مکمل۔ (مشق کا آرڈر: کوئی AX یا رقم نہیں ہلی۔)'],
    [/^Online (.+)$/, 'آن لائن @1'],
    [/^Last seen (.+)$/, 'آخری بار @1'],
    [/^Invite sent to (.+)!$/, '$1 کو دعوت بھیج دی گئی!'],
    [/^Room created! Code: (.+)$/, 'روم بن گیا! کوڈ: $1'],
    [/^Congratulations! You won ([\d,]+) coins!$/, 'مبارک ہو! آپ نے $1 کوائن جیتے!'],
    [/^8 Ball Pool, Ludo, Chess, Carrom, Checkers and Glow Hockey\./, '8 بال پول، لوڈو، شطرنج، کیرم، چیکرز اور گلو ہاکی۔ کمپیوٹر سے کھیلیں یا اصلی پلیئرز کے خلاف AX لگائیں۔']
  ];
  window.AX_LANG_UR = { text, patterns };
})();
