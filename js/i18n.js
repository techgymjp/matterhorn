// 20 言語のテキスト。各言語は KEYS と同じ並び。
const KEYS = ['title','start','howto','close','r_goal','r_fall','r_air','r_water','r_aval','r_gate',
  'k_turn','k_tuck','k_brake','k_jump','k_pause','t_stick','t_jump','t_air',
  'over','goal','c_land','c_impact','c_rock','c_tree','c_building','c_water','c_aval','c_lost',
  'alt','time','score','best','newbest','share','retry','menu',
  'n_aval','n_water','n_off','skim','air','fflip','bflip','paused','resume','loading','s_goal','s_over','sound'];
const LANGS = {
ja: ['日本語', ['マッターホルン\u200b大滑降','スタート','遊び方','閉じる','標高4,478mの頂上から麓の街ツェルマットまで。街に着いたらゴールです。','一度でも転んだらゲームオーバー。','ジャンプ台や崖で飛んで回転。前向きか後ろ向きで着地しましょう。','川や湖は勢いがあれば水面を滑って渡れます。遅いと沈みます。','雪崩に追いつかれないように逃げ切りましょう。','旗の間を続けて通るとボーナス。',
 '曲がる(空中では横回転)','加速姿勢(空中では前宙)','ブレーキ(空中では後宙)','ジャンプ(長押しで高く)','一時停止','左親指をスライドして曲がる。上で加速、下でブレーキ。','右のボタンを長押しして離すとジャンプ。','空中では左親指で回転・宙返り。',
 'ゲームオーバー','ゴール!','着地に失敗','着地の衝撃が強すぎた','岩に衝突','木に衝突','建物に衝突','水に沈んだ','雪崩に巻き込まれた','コースを外れて遭難',
 '標高','タイム','スコア','ベスト','自己ベスト更新!','シェア','もう一度','タイトルへ',
 '雪崩だ!逃げろ!','水面だ!スピードを落とすな!','コースに戻ろう','水面滑走','エア','前宙','後宙','一時停止中','再開','読み込み中','マッターホルンの頂上から麓まで滑り切った!スコア {s}、タイム {t}','マッターホルンを標高 {a}m まで滑り降りた!スコア {s}','音']],
en: ['English', ['Matterhorn Ski Descent','Start','How to play','Close','Ski from the 4,478 m summit down to the village of Zermatt. Reach the village to finish.','One fall and it’s game over.','Fly off kickers and cliffs, spin and flip, then land facing forwards or backwards.','Carry enough speed and you can skim across rivers and lakes. Too slow and you sink.','Stay ahead of the avalanche.','Pass between flags in a row for a bonus.',
 'Turn (spin in the air)','Tuck for speed (front flip in the air)','Brake (backflip in the air)','Jump (hold to go higher)','Pause','Slide your left thumb to turn. Up to speed up, down to brake.','Hold the right button and release to jump.','In the air, use your left thumb to spin and flip.',
 'Game over','You made it!','Bad landing','Landed too hard','Hit a rock','Hit a tree','Hit a building','Sank in the water','Caught by the avalanche','Lost off the course',
 'Altitude','Time','Score','Best','New personal best!','Share','Try again','Title screen',
 'Avalanche! Go!','Water ahead! Keep your speed!','Get back on course','Water skim','Air','Front flip','Backflip','Paused','Resume','Loading','I skied the Matterhorn from summit to village! Score {s}, time {t}','I skied down the Matterhorn to {a} m! Score {s}','Sound']],
es: ['Español', ['Descenso del Cervino en esquí','Empezar','Cómo jugar','Cerrar','Esquía desde la cima, a 4478 m, hasta el pueblo de Zermatt. Al llegar al pueblo, ganas.','Una sola caída y se acaba la partida.','Salta en rampas y acantilados, gira y aterriza mirando hacia delante o hacia atrás.','Con velocidad puedes cruzar ríos y lagos deslizándote sobre el agua. Si vas lento, te hundes.','No dejes que te alcance la avalancha.','Pasa entre banderas seguidas para ganar puntos extra.',
 'Girar (rotar en el aire)','Acelerar (mortal adelante en el aire)','Frenar (mortal atrás en el aire)','Saltar (mantén para subir más)','Pausa','Desliza el pulgar izquierdo para girar. Arriba acelera, abajo frena.','Mantén el botón derecho y suéltalo para saltar.','En el aire, usa el pulgar izquierdo para girar y dar mortales.',
 'Fin de la partida','¡Llegaste!','Mal aterrizaje','Aterrizaje demasiado fuerte','Chocaste con una roca','Chocaste con un árbol','Chocaste con un edificio','Te hundiste en el agua','Te atrapó la avalancha','Te perdiste fuera de la pista',
 'Altitud','Tiempo','Puntos','Récord','¡Nuevo récord personal!','Compartir','Otra vez','Inicio',
 '¡Avalancha! ¡Corre!','¡Agua! ¡No bajes la velocidad!','Vuelve a la pista','Sobre el agua','Salto','Mortal adelante','Mortal atrás','En pausa','Continuar','Cargando','¡Bajé el Cervino esquiando de la cima al pueblo! Puntos {s}, tiempo {t}','¡Bajé el Cervino esquiando hasta los {a} m! Puntos {s}','Sonido']],
pt: ['Português', ['Descida de esqui do Matterhorn','Começar','Como jogar','Fechar','Esquie do cume, a 4.478 m, até a vila de Zermatt. Chegue à vila para vencer.','Uma queda e o jogo acaba.','Salte em rampas e penhascos, gire e pouse virado para a frente ou para trás.','Com velocidade, dá para deslizar sobre rios e lagos. Devagar demais, você afunda.','Não deixe a avalanche alcançar você.','Passe entre bandeiras seguidas para ganhar bônus.',
 'Virar (girar no ar)','Acelerar (mortal para a frente no ar)','Frear (mortal para trás no ar)','Saltar (segure para ir mais alto)','Pausar','Deslize o polegar esquerdo para virar. Para cima acelera, para baixo freia.','Segure o botão direito e solte para saltar.','No ar, use o polegar esquerdo para girar e dar mortais.',
 'Fim de jogo','Você chegou!','Pouso ruim','Pouso forte demais','Bateu em uma pedra','Bateu em uma árvore','Bateu em um prédio','Afundou na água','Pego pela avalanche','Perdido fora da pista',
 'Altitude','Tempo','Pontos','Recorde','Novo recorde pessoal!','Compartilhar','De novo','Início',
 'Avalanche! Fuja!','Água à frente! Mantenha a velocidade!','Volte para a pista','Sobre a água','Salto','Mortal para a frente','Mortal para trás','Pausado','Continuar','Carregando','Desci o Matterhorn de esqui, do cume até a vila! Pontos {s}, tempo {t}','Desci o Matterhorn de esqui até {a} m! Pontos {s}','Som']],
de: ['Deutsch', ['Matterhorn-Skiabfahrt','Start','Anleitung','Schließen','Fahre vom 4478 m hohen Gipfel hinunter nach Zermatt. Im Dorf bist du im Ziel.','Ein Sturz und das Spiel ist vorbei.','Springe über Schanzen und Klippen, drehe dich und lande vorwärts oder rückwärts.','Mit genug Tempo gleitest du über Flüsse und Seen. Zu langsam, und du gehst unter.','Lass dich nicht von der Lawine einholen.','Fahre mehrmals nacheinander zwischen den Fahnen durch für einen Bonus.',
 'Lenken (in der Luft: Drehung)','Hocke für Tempo (in der Luft: Vorwärtssalto)','Bremsen (in der Luft: Rückwärtssalto)','Springen (halten für mehr Höhe)','Pause','Linken Daumen schieben zum Lenken. Nach oben schneller, nach unten bremsen.','Rechten Knopf halten und loslassen zum Springen.','In der Luft mit dem linken Daumen drehen und Saltos schlagen.',
 'Game over','Im Ziel!','Schlechte Landung','Zu harte Landung','Gegen einen Felsen gefahren','Gegen einen Baum gefahren','Gegen ein Haus gefahren','Im Wasser versunken','Von der Lawine erfasst','Abseits der Strecke verirrt',
 'Höhe','Zeit','Punkte','Bestwert','Neuer Bestwert!','Teilen','Nochmal','Startbildschirm',
 'Lawine! Weg hier!','Wasser voraus! Tempo halten!','Zurück auf die Strecke','Wassergleiten','Sprung','Vorwärtssalto','Rückwärtssalto','Pause','Weiter','Wird geladen','Ich bin das Matterhorn vom Gipfel bis ins Dorf abgefahren! Punkte {s}, Zeit {t}','Ich bin das Matterhorn bis auf {a} m abgefahren! Punkte {s}','Ton']],
fr: ['Français', ['Descente du Cervin à ski','Jouer','Comment jouer','Fermer','Skiez du sommet, à 4 478 m, jusqu’au village de Zermatt. Le village, c’est l’arrivée.','Une seule chute et la partie est finie.','Décollez des tremplins et des falaises, tournez, puis retombez face à la pente ou à l’envers.','Avec assez de vitesse, vous glissez sur les rivières et les lacs. Trop lent, vous coulez.','Ne laissez pas l’avalanche vous rattraper.','Passez entre les drapeaux à la suite pour un bonus.',
 'Tourner (rotation en l’air)','Accélérer (salto avant en l’air)','Freiner (salto arrière en l’air)','Sauter (maintenir pour aller plus haut)','Pause','Glissez le pouce gauche pour tourner. Vers le haut pour accélérer, vers le bas pour freiner.','Maintenez le bouton droit puis relâchez pour sauter.','En l’air, le pouce gauche fait tourner et faire des saltos.',
 'Partie terminée','Arrivée !','Mauvaise réception','Réception trop violente','Percuté un rocher','Percuté un arbre','Percuté un bâtiment','Coulé dans l’eau','Emporté par l’avalanche','Perdu hors-piste',
 'Altitude','Temps','Score','Record','Nouveau record !','Partager','Rejouer','Accueil',
 'Avalanche ! Fuyez !','De l’eau ! Gardez votre vitesse !','Revenez sur la piste','Glisse sur l’eau','Saut','Salto avant','Salto arrière','En pause','Reprendre','Chargement','J’ai descendu le Cervin à ski, du sommet au village ! Score {s}, temps {t}','J’ai descendu le Cervin à ski jusqu’à {a} m ! Score {s}','Son']],
it: ['Italiano', ['Discesa del Cervino sugli sci','Inizia','Come si gioca','Chiudi','Scia dalla vetta, a 4.478 m, fino al paese di Zermatt. Arrivi in paese e hai vinto.','Una sola caduta e la partita finisce.','Salta da rampe e dirupi, ruota e atterra in avanti o all’indietro.','Con abbastanza velocità scivoli su fiumi e laghi. Troppo piano e affondi.','Non farti raggiungere dalla valanga.','Passa tra le bandiere di seguito per un bonus.',
 'Curvare (ruotare in aria)','Accelerare (salto mortale avanti in aria)','Frenare (salto mortale indietro in aria)','Saltare (tieni premuto per andare più in alto)','Pausa','Fai scorrere il pollice sinistro per curvare. In su acceleri, in giù freni.','Tieni premuto il pulsante a destra e rilascia per saltare.','In aria usa il pollice sinistro per ruotare e fare capriole.',
 'Partita finita','Traguardo!','Atterraggio sbagliato','Atterraggio troppo duro','Hai colpito una roccia','Hai colpito un albero','Hai colpito un edificio','Sei affondato','Travolto dalla valanga','Disperso fuori pista',
 'Quota','Tempo','Punti','Record','Nuovo record personale!','Condividi','Riprova','Inizio',
 'Valanga! Scappa!','Acqua! Non rallentare!','Torna in pista','Scivolata sull’acqua','Salto','Mortale avanti','Mortale indietro','In pausa','Riprendi','Caricamento','Ho sceso il Cervino con gli sci, dalla vetta al paese! Punti {s}, tempo {t}','Ho sceso il Cervino con gli sci fino a {a} m! Punti {s}','Audio']],
ko: ['한국어', ['마터호른 스키 대활강','시작','플레이 방법','닫기','해발 4,478m 정상에서 산기슭 마을 체르마트까지. 마을에 도착하면 골인입니다.','한 번이라도 넘어지면 게임 오버.','점프대와 절벽에서 날아올라 회전하고, 앞이나 뒤를 보고 착지하세요.','속도가 충분하면 강과 호수 위를 미끄러져 건널 수 있습니다. 느리면 가라앉습니다.','눈사태에 따라잡히지 마세요.','깃발 사이를 연속으로 통과하면 보너스.',
 '방향 전환 (공중에서 회전)','가속 자세 (공중에서 앞공중제비)','브레이크 (공중에서 뒤공중제비)','점프 (길게 누르면 더 높이)','일시정지','왼쪽 엄지를 밀어 방향 전환. 위로 가속, 아래로 브레이크.','오른쪽 버튼을 길게 눌렀다 떼면 점프.','공중에서는 왼쪽 엄지로 회전과 공중제비.',
 '게임 오버','골인!','착지 실패','착지 충격이 너무 컸음','바위에 충돌','나무에 충돌','건물에 충돌','물에 빠짐','눈사태에 휩쓸림','코스를 벗어나 조난',
 '고도','시간','점수','최고','최고 기록 갱신!','공유','다시 하기','처음 화면',
 '눈사태다! 도망쳐!','물이다! 속도를 늦추지 마!','코스로 돌아가세요','수면 활주','점프','앞공중제비','뒤공중제비','일시정지','계속하기','불러오는 중','마터호른 정상에서 마을까지 스키로 완주했다! 점수 {s}, 시간 {t}','마터호른을 해발 {a}m까지 스키로 내려왔다! 점수 {s}','소리']],
'zh-Hant': ['繁體中文', ['馬特洪峰滑雪大冒險','開始','玩法說明','關閉','從海拔 4,478 公尺的山頂滑到山腳小鎮策馬特,抵達小鎮就過關。','只要跌倒一次,遊戲就結束。','從跳台和懸崖飛出並旋轉,面朝前或朝後落地。','速度夠快就能滑過河流和湖面,太慢會沉下去。','別被雪崩追上。','連續通過旗門可得獎勵分。',
 '轉彎(空中水平旋轉)','加速姿勢(空中前空翻)','煞車(空中後空翻)','跳躍(按住可跳更高)','暫停','滑動左手拇指轉彎,往上加速,往下煞車。','按住右側按鈕再放開即可跳躍。','在空中用左手拇指旋轉和空翻。',
 '遊戲結束','抵達終點!','落地失敗','落地衝擊太大','撞上岩石','撞上樹木','撞上建築物','沉入水中','被雪崩吞沒','偏離路線遇難',
 '海拔','時間','分數','最佳','刷新個人紀錄!','分享','再玩一次','回到標題',
 '雪崩!快逃!','前方有水!別減速!','回到路線上','水面滑行','騰空','前空翻','後空翻','已暫停','繼續','載入中','我從馬特洪峰山頂一路滑到山腳小鎮!分數 {s},時間 {t}','我從馬特洪峰滑到海拔 {a} 公尺!分數 {s}','聲音']],
id: ['Bahasa Indonesia', ['Meluncur dari Puncak Matterhorn','Mulai','Cara bermain','Tutup','Main ski dari puncak setinggi 4.478 m sampai ke desa Zermatt. Sampai di desa berarti finis.','Sekali jatuh, permainan selesai.','Lompat dari tanjakan dan tebing, berputar, lalu mendarat menghadap depan atau belakang.','Dengan cukup cepat kamu bisa meluncur di atas sungai dan danau. Terlalu pelan, kamu tenggelam.','Jangan sampai terkejar longsoran salju.','Lewati celah bendera berturut-turut untuk bonus.',
 'Belok (berputar di udara)','Percepat (salto depan di udara)','Rem (salto belakang di udara)','Lompat (tahan agar lebih tinggi)','Jeda','Geser jempol kiri untuk belok. Ke atas untuk cepat, ke bawah untuk rem.','Tahan tombol kanan lalu lepas untuk melompat.','Di udara, pakai jempol kiri untuk berputar dan salto.',
 'Permainan selesai','Finis!','Gagal mendarat','Mendarat terlalu keras','Menabrak batu','Menabrak pohon','Menabrak bangunan','Tenggelam','Tersapu longsoran salju','Tersesat di luar jalur',
 'Ketinggian','Waktu','Skor','Terbaik','Rekor pribadi baru!','Bagikan','Main lagi','Layar awal',
 'Longsor! Lari!','Ada air! Jangan melambat!','Kembali ke jalur','Meluncur di air','Melayang','Salto depan','Salto belakang','Dijeda','Lanjutkan','Memuat','Aku berski dari puncak Matterhorn sampai ke desa! Skor {s}, waktu {t}','Aku berski turun Matterhorn sampai {a} m! Skor {s}','Suara']],
ru: ['Русский', ['Маттерхорн: спуск на лыжах','Начать','Как играть','Закрыть','Спуститесь с вершины высотой 4478 м в деревню Церматт. Деревня и есть финиш.','Одно падение — и игра окончена.','Взлетайте с трамплинов и скал, вращайтесь и приземляйтесь лицом или спиной вперёд.','На скорости можно проскользнуть по реке или озеру. Слишком медленно — утонете.','Не дайте лавине вас догнать.','Проезжайте между флагами подряд, чтобы получить бонус.',
 'Поворот (в воздухе — вращение)','Разгон (в воздухе — сальто вперёд)','Тормоз (в воздухе — сальто назад)','Прыжок (держите, чтобы прыгнуть выше)','Пауза','Ведите левым пальцем, чтобы повернуть. Вверх — быстрее, вниз — тормоз.','Удерживайте кнопку справа и отпустите, чтобы прыгнуть.','В воздухе вращайтесь и делайте сальто левым пальцем.',
 'Игра окончена','Финиш!','Неудачное приземление','Слишком жёсткое приземление','Удар о скалу','Удар о дерево','Удар о здание','Утонули','Накрыло лавиной','Заблудились вне трассы',
 'Высота','Время','Очки','Рекорд','Новый личный рекорд!','Поделиться','Ещё раз','В начало',
 'Лавина! Бегите!','Впереди вода! Не сбавляйте скорость!','Вернитесь на трассу','Скольжение по воде','Полёт','Сальто вперёд','Сальто назад','Пауза','Продолжить','Загрузка','Я на лыжах с вершины Маттерхорна до самой деревни! Очки {s}, время {t}','Мой спуск с Маттерхорна: до высоты {a} м! Очки {s}','Звук']],
vi: ['Tiếng Việt', ['Trượt tuyết từ đỉnh Matterhorn','Bắt đầu','Cách chơi','Đóng','Trượt từ đỉnh cao 4.478 m xuống thị trấn Zermatt dưới chân núi. Đến thị trấn là về đích.','Chỉ cần ngã một lần là thua.','Bay khỏi dốc nhảy và vách đá, xoay người rồi tiếp đất hướng trước hoặc hướng sau.','Đủ nhanh thì có thể lướt qua sông và hồ. Quá chậm sẽ chìm.','Đừng để tuyết lở đuổi kịp.','Đi qua giữa các cặp cờ liên tiếp để được thưởng điểm.',
 'Rẽ (xoay ngang khi trên không)','Tăng tốc (lộn trước khi trên không)','Phanh (lộn sau khi trên không)','Nhảy (giữ lâu để nhảy cao)','Tạm dừng','Trượt ngón cái trái để rẽ. Lên để tăng tốc, xuống để phanh.','Giữ nút bên phải rồi thả để nhảy.','Khi trên không, dùng ngón cái trái để xoay và lộn.',
 'Thua rồi','Về đích!','Tiếp đất hỏng','Tiếp đất quá mạnh','Đâm vào đá','Đâm vào cây','Đâm vào nhà','Chìm xuống nước','Bị tuyết lở cuốn','Lạc khỏi đường trượt',
 'Độ cao','Thời gian','Điểm','Kỷ lục','Kỷ lục cá nhân mới!','Chia sẻ','Chơi lại','Màn hình đầu',
 'Tuyết lở! Chạy đi!','Có nước! Giữ tốc độ!','Quay lại đường trượt','Lướt nước','Bay','Lộn trước','Lộn sau','Đang tạm dừng','Tiếp tục','Đang tải','Mình đã trượt tuyết từ đỉnh Matterhorn xuống tận thị trấn! Điểm {s}, thời gian {t}','Mình đã trượt xuống Matterhorn đến độ cao {a} m! Điểm {s}','Âm thanh']],
tr: ['Türkçe', ['Matterhorn Kayak İnişi','Başla','Nasıl oynanır','Kapat','4.478 m yükseklikteki zirveden Zermatt köyüne kayın. Köye varınca oyunu bitirirsiniz.','Bir kez düşerseniz oyun biter.','Rampalardan ve uçurumlardan uçun, dönün, öne ya da arkaya bakarak inin.','Yeterince hızlıysanız nehirlerin ve göllerin üstünden kayabilirsiniz. Yavaşsanız batarsınız.','Çığın size yetişmesine izin vermeyin.','Bayrakların arasından art arda geçerek bonus kazanın.',
 'Dön (havada kendi çevresinde)','Hızlan (havada öne takla)','Fren (havada geriye takla)','Zıpla (yükselmek için basılı tut)','Duraklat','Dönmek için sol başparmağı kaydırın. Yukarı hızlanır, aşağı fren yapar.','Zıplamak için sağdaki düğmeyi basılı tutup bırakın.','Havada sol başparmakla dönün ve takla atın.',
 'Oyun bitti','Vardınız!','Kötü iniş','Çok sert iniş','Kayaya çarptınız','Ağaca çarptınız','Binaya çarptınız','Suya battınız','Çığ altında kaldınız','Pist dışında kayboldunuz',
 'Yükseklik','Süre','Puan','En iyi','Yeni kişisel rekor!','Paylaş','Tekrar','Ana ekran',
 'Çığ! Kaçın!','İleride su var! Hızınızı koruyun!','Piste dönün','Su üstünde kayma','Uçuş','Öne takla','Geriye takla','Duraklatıldı','Devam et','Yükleniyor','Matterhorn’un zirvesinden köye kadar kayakla indim! Puan {s}, süre {t}','Matterhorn’dan {a} m yüksekliğe kadar kayakla indim! Puan {s}','Ses']],
th: ['ไทย', ['สกีลงจากยอดเขามัทเทอร์ฮอร์น','เริ่ม','วิธีเล่น','ปิด','สกีจากยอดเขาสูง 4,478 เมตร ลงไปถึงเมืองเซอร์แมทที่ตีนเขา ถึงเมืองเมื่อไรคือเข้าเส้นชัย','ล้มแค่ครั้งเดียว เกมจบทันที','พุ่งออกจากเนินกระโดดและหน้าผา หมุนตัว แล้วลงพื้นโดยหันหน้าหรือหันหลัง','ถ้าเร็วพอจะไถลข้ามแม่น้ำและทะเลสาบได้ ถ้าช้าไปจะจม','อย่าให้หิมะถล่มไล่ทัน','ผ่านระหว่างธงติดต่อกันเพื่อรับโบนัส',
 'เลี้ยว (หมุนตัวกลางอากาศ)','เร่งความเร็ว (ตีลังกาหน้ากลางอากาศ)','เบรก (ตีลังกาหลังกลางอากาศ)','กระโดด (กดค้างเพื่อกระโดดสูง)','หยุดชั่วคราว','เลื่อนนิ้วโป้งซ้ายเพื่อเลี้ยว ขึ้นเพื่อเร่ง ลงเพื่อเบรก','กดปุ่มขวาค้างแล้วปล่อยเพื่อกระโดด','กลางอากาศใช้นิ้วโป้งซ้ายหมุนตัวและตีลังกา',
 'เกมจบ','เข้าเส้นชัย!','ลงพื้นพลาด','ลงพื้นแรงเกินไป','ชนหิน','ชนต้นไม้','ชนอาคาร','จมน้ำ','ถูกหิมะถล่มกลืน','หลงออกนอกเส้นทาง',
 'ความสูง','เวลา','คะแนน','ดีที่สุด','ทำลายสถิติตัวเอง!','แชร์','เล่นอีกครั้ง','หน้าแรก',
 'หิมะถล่ม! หนีเร็ว!','ข้างหน้ามีน้ำ! อย่าลดความเร็ว!','กลับเข้าเส้นทาง','ไถลบนน้ำ','ลอยตัว','ตีลังกาหน้า','ตีลังกาหลัง','หยุดอยู่','เล่นต่อ','กำลังโหลด','สกีจากยอดเขามัทเทอร์ฮอร์นลงมาถึงเมืองได้แล้ว! คะแนน {s} เวลา {t}','สกีลงเขามัทเทอร์ฮอร์นมาถึงความสูง {a} เมตร! คะแนน {s}','เสียง']],
ar: ['العربية', ['التزلج من قمة ماترهورن','ابدأ','طريقة اللعب','إغلاق','تزلّج من القمة على ارتفاع 4478 مترًا حتى بلدة زيرمات. الوصول إلى البلدة هو خط النهاية.','سقطة واحدة تنهي اللعبة.','انطلق من المنصات والمنحدرات ودُر في الهواء، ثم اهبط متجهًا للأمام أو للخلف.','بالسرعة الكافية يمكنك الانزلاق فوق الأنهار والبحيرات. وإن أبطأت فستغرق.','لا تدع الانهيار الثلجي يلحق بك.','اعبر بين الأعلام بالتتابع لتحصل على نقاط إضافية.',
 'الانعطاف (دوران في الهواء)','التسارع (شقلبة أمامية في الهواء)','الفرملة (شقلبة خلفية في الهواء)','القفز (اضغط مطولًا لقفزة أعلى)','إيقاف مؤقت','حرّك إبهامك الأيسر للانعطاف. للأعلى للتسارع وللأسفل للفرملة.','اضغط الزر الأيمن مطولًا ثم اتركه للقفز.','في الهواء استخدم إبهامك الأيسر للدوران والشقلبة.',
 'انتهت اللعبة','وصلت!','هبوط فاشل','هبوط عنيف جدًا','اصطدمت بصخرة','اصطدمت بشجرة','اصطدمت بمبنى','غرقت في الماء','جرفك الانهيار الثلجي','ضللت الطريق خارج المسار',
 'الارتفاع','الوقت','النقاط','الأفضل','رقم شخصي جديد!','مشاركة','مرة أخرى','الشاشة الرئيسية',
 'انهيار ثلجي! اهرب!','ماء أمامك! حافظ على سرعتك!','عُد إلى المسار','انزلاق على الماء','تحليق','شقلبة أمامية','شقلبة خلفية','متوقف مؤقتًا','متابعة','جارٍ التحميل','تزلّجت من قمة ماترهورن حتى البلدة! النقاط {s}، الوقت {t}','تزلّجت على ماترهورن حتى ارتفاع {a} م! النقاط {s}','الصوت']],
hi: ['हिन्दी', ['मैटरहॉर्न शिखर से स्की','शुरू करें','कैसे खेलें','बंद करें','4,478 मीटर ऊँचे शिखर से नीचे ज़रमैट कस्बे तक स्की करें। कस्बे पहुँचना ही मंज़िल है।','एक बार गिरे तो खेल खत्म।','रैंप और चट्टानों से उड़ें, घूमें, और आगे या पीछे की ओर मुँह करके उतरें।','पर्याप्त गति हो तो नदी और झील की सतह पर फिसलकर पार कर सकते हैं। धीमे हुए तो डूब जाएँगे।','हिमस्खलन को अपने तक न पहुँचने दें।','झंडों के बीच से लगातार निकलने पर बोनस मिलेगा।',
 'मुड़ें (हवा में घूमें)','गति बढ़ाएँ (हवा में आगे की कलाबाज़ी)','ब्रेक (हवा में पीछे की कलाबाज़ी)','कूदें (ऊँचा कूदने के लिए दबाए रखें)','रोकें','मुड़ने के लिए बायाँ अँगूठा सरकाएँ। ऊपर से गति, नीचे से ब्रेक।','कूदने के लिए दायाँ बटन दबाए रखें और छोड़ें।','हवा में बाएँ अँगूठे से घूमें और कलाबाज़ी करें।',
 'खेल खत्म','मंज़िल मिल गई!','गलत लैंडिंग','बहुत ज़ोर से उतरे','चट्टान से टकराए','पेड़ से टकराए','इमारत से टकराए','पानी में डूब गए','हिमस्खलन में फँस गए','रास्ते से भटक गए',
 'ऊँचाई','समय','स्कोर','सर्वश्रेष्ठ','नया निजी रिकॉर्ड!','शेयर करें','फिर से खेलें','मुख्य स्क्रीन',
 'हिमस्खलन! भागो!','आगे पानी है! गति बनाए रखें!','रास्ते पर लौटें','पानी पर फिसलन','उड़ान','आगे की कलाबाज़ी','पीछे की कलाबाज़ी','रुका हुआ','जारी रखें','लोड हो रहा है','मैंने मैटरहॉर्न के शिखर से कस्बे तक स्की की! स्कोर {s}, समय {t}','मैंने मैटरहॉर्न पर {a} मीटर की ऊँचाई तक स्की की! स्कोर {s}','ध्वनि']],
bn: ['বাংলা', ['ম্যাটারহর্ন চূড়া থেকে স্কি','শুরু','কীভাবে খেলবেন','বন্ধ করুন','৪,৪৭৮ মিটার উঁচু চূড়া থেকে নিচের জেরমাট শহর পর্যন্ত স্কি করুন। শহরে পৌঁছালেই শেষ।','একবার পড়লেই খেলা শেষ।','র‍্যাম্প আর খাড়া পাহাড় থেকে উড়ে ঘুরুন, তারপর সামনে বা পেছনে মুখ করে নামুন।','যথেষ্ট গতি থাকলে নদী ও হ্রদের ওপর দিয়ে পিছলে যেতে পারবেন। ধীর হলে ডুবে যাবেন।','তুষারধস যেন আপনাকে ধরতে না পারে।','পরপর পতাকার মাঝ দিয়ে গেলে বোনাস।',
 'বাঁক নিন (শূন্যে ঘুরুন)','গতি বাড়ান (শূন্যে সামনে ডিগবাজি)','ব্রেক (শূন্যে পেছনে ডিগবাজি)','লাফ (বেশি উঁচুতে যেতে চেপে রাখুন)','বিরতি','বাঁক নিতে বাঁ বুড়ো আঙুল সরান। ওপরে গতি, নিচে ব্রেক।','লাফ দিতে ডান বোতাম চেপে ধরে ছাড়ুন।','শূন্যে বাঁ বুড়ো আঙুল দিয়ে ঘুরুন ও ডিগবাজি দিন।',
 'খেলা শেষ','পৌঁছে গেছেন!','ভুল অবতরণ','খুব জোরে নেমেছেন','পাথরে ধাক্কা','গাছে ধাক্কা','দালানে ধাক্কা','পানিতে ডুবে গেছেন','তুষারধসে চাপা পড়েছেন','পথ হারিয়েছেন',
 'উচ্চতা','সময়','স্কোর','সেরা','নতুন ব্যক্তিগত রেকর্ড!','শেয়ার','আবার খেলুন','শুরুর পর্দা',
 'তুষারধস! পালান!','সামনে পানি! গতি ধরে রাখুন!','পথে ফিরে আসুন','পানির ওপর স্কি','শূন্যে','সামনে ডিগবাজি','পেছনে ডিগবাজি','বিরতি চলছে','চালিয়ে যান','লোড হচ্ছে','ম্যাটারহর্নের চূড়া থেকে শহর পর্যন্ত স্কি করে নেমেছি! স্কোর {s}, সময় {t}','ম্যাটারহর্ন থেকে {a} মিটার উচ্চতা পর্যন্ত স্কি করে নেমেছি! স্কোর {s}','শব্দ']],
ur: ['اردو', ['میٹرہارن کی چوٹی سے اسکی','شروع کریں','کھیلنے کا طریقہ','بند کریں','4,478 میٹر اونچی چوٹی سے نیچے زرمٹ قصبے تک اسکی کریں۔ قصبے پہنچنا ہی منزل ہے۔','ایک بار گرے تو کھیل ختم۔','ریمپ اور چٹانوں سے اڑیں، گھومیں، پھر آگے یا پیچھے رخ کر کے اتریں۔','رفتار کافی ہو تو دریا اور جھیل کی سطح پر پھسل کر پار ہو سکتے ہیں۔ آہستہ ہوئے تو ڈوب جائیں گے۔','برفانی تودے کو خود تک نہ پہنچنے دیں۔','جھنڈوں کے درمیان سے لگاتار گزرنے پر بونس ملے گا۔',
 'مڑیں (ہوا میں گھومیں)','رفتار بڑھائیں (ہوا میں آگے قلابازی)','بریک (ہوا میں پیچھے قلابازی)','چھلانگ (اونچی چھلانگ کے لیے دبائے رکھیں)','وقفہ','مڑنے کے لیے بایاں انگوٹھا سرکائیں۔ اوپر سے رفتار، نیچے سے بریک۔','چھلانگ کے لیے دایاں بٹن دبا کر چھوڑیں۔','ہوا میں بائیں انگوٹھے سے گھومیں اور قلابازی کھائیں۔',
 'کھیل ختم','منزل مل گئی!','غلط لینڈنگ','بہت زور سے اترے','چٹان سے ٹکرا گئے','درخت سے ٹکرا گئے','عمارت سے ٹکرا گئے','پانی میں ڈوب گئے','برفانی تودے میں دب گئے','راستے سے بھٹک گئے',
 'بلندی','وقت','اسکور','بہترین','نیا ذاتی ریکارڈ!','شیئر کریں','دوبارہ کھیلیں','مرکزی اسکرین',
 'برفانی تودہ! بھاگو!','آگے پانی ہے! رفتار برقرار رکھیں!','راستے پر واپس آئیں','پانی پر پھسلن','اڑان','آگے قلابازی','پیچھے قلابازی','رکا ہوا','جاری رکھیں','لوڈ ہو رہا ہے','میں نے میٹرہارن کی چوٹی سے قصبے تک اسکی کی! اسکور {s}، وقت {t}','میں نے میٹرہارن پر {a} میٹر کی بلندی تک اسکی کی! اسکور {s}','آواز']],
sw: ['Kiswahili', ['Kuteleza Theluji Kutoka Kilele cha Matterhorn','Anza','Jinsi ya kucheza','Funga','Teleza kutoka kilele cha mita 4,478 hadi mji wa Zermatt chini ya mlima. Ukifika mjini umemaliza.','Ukianguka mara moja tu, mchezo umeisha.','Ruka kutoka kwenye vilima na miamba, zunguka, kisha tua ukitazama mbele au nyuma.','Ukiwa na kasi ya kutosha unaweza kuteleza juu ya mito na maziwa. Ukiwa polepole utazama.','Usikubali kufikiwa na maporomoko ya theluji.','Pita kati ya bendera mfululizo upate alama za ziada.',
 'Geuka (zunguka hewani)','Ongeza kasi (sarakasi ya mbele hewani)','Breki (sarakasi ya nyuma hewani)','Ruka (shikilia kuruka juu zaidi)','Simamisha','Telezesha kidole gumba cha kushoto kugeuka. Juu kuongeza kasi, chini kufunga breki.','Shikilia kitufe cha kulia kisha achia ili kuruka.','Hewani, tumia kidole gumba cha kushoto kuzunguka na kupiga sarakasi.',
 'Mchezo umeisha','Umefika!','Umetua vibaya','Umetua kwa nguvu mno','Umegonga mwamba','Umegonga mti','Umegonga jengo','Umezama majini','Umefunikwa na maporomoko','Umepotea nje ya njia',
 'Mwinuko','Muda','Alama','Bora','Rekodi mpya yako!','Shiriki','Cheza tena','Mwanzo',
 'Maporomoko! Kimbia!','Maji mbele! Usipunguze kasi!','Rudi kwenye njia','Kuteleza majini','Hewani','Sarakasi ya mbele','Sarakasi ya nyuma','Imesimamishwa','Endelea','Inapakia','Nimeteleza kutoka kilele cha Matterhorn hadi mjini! Alama {s}, muda {t}','Nimeteleza Matterhorn hadi mwinuko wa mita {a}! Alama {s}','Sauti']],
ta: ['தமிழ்', ['மேட்டர்ஹார்ன் சிகர பனிச்சறுக்கு','தொடங்கு','விளையாடும் முறை','மூடு','4,478 மீ உயர சிகரத்திலிருந்து அடிவாரத்தில் உள்ள செர்மாட் ஊர் வரை சறுக்குங்கள். ஊரை அடைந்தால் வெற்றி.','ஒருமுறை விழுந்தாலே ஆட்டம் முடிந்தது.','சாய்தளங்களிலும் பாறை விளிம்புகளிலும் பறந்து சுழன்று, முன்னோக்கி அல்லது பின்னோக்கி தரையிறங்குங்கள்.','போதிய வேகம் இருந்தால் ஆறு, ஏரி மீது சறுக்கிக் கடக்கலாம். மெதுவானால் மூழ்குவீர்கள்.','பனிச்சரிவு உங்களைப் பிடிக்க விடாதீர்கள்.','கொடிகளுக்கு இடையே தொடர்ந்து சென்றால் கூடுதல் புள்ளிகள்.',
 'திரும்பு (காற்றில் சுழல்)','வேகம் கூட்டு (காற்றில் முன் குட்டிக்கரணம்)','பிரேக் (காற்றில் பின் குட்டிக்கரணம்)','குதி (உயரமாகக் குதிக்க அழுத்திப் பிடிக்கவும்)','இடைநிறுத்து','திரும்ப இடது கட்டைவிரலை நகர்த்தவும். மேலே வேகம், கீழே பிரேக்.','குதிக்க வலது பொத்தானை அழுத்திப் பிடித்து விடவும்.','காற்றில் இடது கட்டைவிரலால் சுழன்று குட்டிக்கரணம் அடிக்கவும்.',
 'ஆட்டம் முடிந்தது','வந்து சேர்ந்தீர்கள்!','தவறான தரையிறக்கம்','மிக வேகமாகத் தரையில் மோதினீர்கள்','பாறையில் மோதினீர்கள்','மரத்தில் மோதினீர்கள்','கட்டடத்தில் மோதினீர்கள்','நீரில் மூழ்கினீர்கள்','பனிச்சரிவில் சிக்கினீர்கள்','பாதையை விட்டு வழிதவறினீர்கள்',
 'உயரம்','நேரம்','புள்ளிகள்','சிறந்தது','புதிய தனிப்பட்ட சாதனை!','பகிர்','மீண்டும்','முகப்பு',
 'பனிச்சரிவு! ஓடுங்கள்!','முன்னால் நீர்! வேகத்தைக் குறைக்காதீர்கள்!','பாதைக்குத் திரும்புங்கள்','நீர்மேல் சறுக்கல்','பறத்தல்','முன் குட்டிக்கரணம்','பின் குட்டிக்கரணம்','இடைநிறுத்தப்பட்டது','தொடர்','ஏற்றுகிறது','மேட்டர்ஹார்ன் சிகரத்திலிருந்து ஊர் வரை சறுக்கி வந்தேன்! புள்ளிகள் {s}, நேரம் {t}','மேட்டர்ஹார்னில் {a} மீ உயரம் வரை சறுக்கி இறங்கினேன்! புள்ளிகள் {s}','ஒலி']],
};
// アプリ版だけで使う文字
const KEYS_APP = ['cont','watch','giveup','left','redo','privacy','adset'];
const LANGS_APP = {
ja: ['転ぶ前からやり直す?','広告を見てやり直す','あきらめる','残り {n} 回','やり直し {n} 回','プライバシーポリシー','広告の設定'],
en: ['Go back to before the fall?','Watch an ad to retry','Give up','{n} left','Retries used: {n}','Privacy policy','Ad settings'],
es: ['¿Volver a antes de la caída?','Ver un anuncio y seguir','Rendirse','Quedan {n}','Reintentos: {n}','Política de privacidad','Ajustes de anuncios'],
pt: ['Voltar para antes da queda?','Ver um anúncio e continuar','Desistir','Restam {n}','Novas tentativas: {n}','Política de privacidade','Configurações de anúncios'],
de: ['Zurück vor den Sturz?','Werbung ansehen und weiter','Aufgeben','Noch {n}','Neuversuche: {n}','Datenschutzerklärung','Werbeeinstellungen'],
fr: ['Revenir avant la chute ?','Voir une pub et reprendre','Abandonner','Il en reste {n}','Reprises : {n}','Politique de confidentialité','Paramètres des annonces'],
it: ['Tornare a prima della caduta?','Guarda un annuncio e riprova','Rinuncia','Ne restano {n}','Riprese: {n}','Informativa sulla privacy','Impostazioni annunci'],
ko: ['넘어지기 전으로 돌아갈까요?','광고 보고 다시 도전','포기하기','{n}회 남음','다시 도전 {n}회','개인정보처리방침','광고 설정'],
'zh-Hant': ['回到摔倒之前?','看廣告再試一次','放棄','剩餘 {n} 次','重來 {n} 次','隱私權政策','廣告設定'],
id: ['Kembali ke sebelum jatuh?','Tonton iklan untuk mengulang','Menyerah','Sisa {n}','Pengulangan: {n}','Kebijakan privasi','Setelan iklan'],
ru: ['Вернуться к моменту до падения?','Посмотреть рекламу и продолжить','Сдаться','Осталось: {n}','Повторов: {n}','Политика конфиденциальности','Настройки рекламы'],
vi: ['Quay lại trước khi ngã?','Xem quảng cáo để thử lại','Bỏ cuộc','Còn {n} lần','Số lần thử lại: {n}','Chính sách quyền riêng tư','Cài đặt quảng cáo'],
tr: ['Düşmeden önceye dön?','Reklam izle, tekrar dene','Vazgeç','Kalan: {n}','Tekrar sayısı: {n}','Gizlilik politikası','Reklam ayarları'],
th: ['ย้อนกลับไปก่อนล้มไหม?','ดูโฆษณาเพื่อลองใหม่','ยอมแพ้','เหลือ {n} ครั้ง','ลองใหม่ {n} ครั้ง','นโยบายความเป็นส่วนตัว','การตั้งค่าโฆษณา'],
ar: ['العودة إلى ما قبل السقوط؟','شاهد إعلانًا وحاول مجددًا','استسلام','المتبقي: {n}','مرات الإعادة: {n}','سياسة الخصوصية','إعدادات الإعلانات'],
hi: ['गिरने से पहले पर लौटें?','विज्ञापन देखकर फिर कोशिश करें','हार मानें','{n} बाकी','दोबारा कोशिश: {n}','गोपनीयता नीति','विज्ञापन सेटिंग'],
bn: ['পড়ার আগে ফিরে যাবেন?','বিজ্ঞাপন দেখে আবার চেষ্টা','হাল ছাড়ুন','বাকি {n} বার','আবার চেষ্টা: {n}','গোপনীয়তা নীতি','বিজ্ঞাপন সেটিংস'],
ur: ['گرنے سے پہلے واپس جائیں؟','اشتہار دیکھ کر دوبارہ کوشش کریں','ہار مانیں','باقی: {n}','دوبارہ کوششیں: {n}','رازداری کی پالیسی','اشتہار کی ترتیبات'],
sw: ['Rudi kabla ya kuanguka?','Tazama tangazo ujaribu tena','Kata tamaa','Zimebaki {n}','Marudio: {n}','Sera ya faragha','Mipangilio ya matangazo'],
ta: ['விழுவதற்கு முன் திரும்பவா?','விளம்பரம் பார்த்து மீண்டும் முயல்க','கைவிடு','மீதம் {n}','மறுமுயற்சிகள்: {n}','தனியுரிமைக் கொள்கை','விளம்பர அமைப்புகள்'],
};
let LANG = 'en', TX = {};
function setLang(l) {
  if (!LANGS[l]) l = 'en';
  LANG = l; TX = {};
  KEYS.forEach((k, i) => TX[k] = LANGS[l][1][i]);
  KEYS_APP.forEach((k, i) => TX[k] = LANGS_APP[l][i]);
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' || l === 'ur' ? 'rtl' : 'ltr';
  document.title = TX.title.replace('\u200b', '');
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = TX[e.dataset.t]);
  document.querySelectorAll('.privacy').forEach(e => e.href = l === 'ja' ? 'https://techgym.jp/privacy-policy/' : 'https://techgym.jp/privacy-policy-en/');
  try { localStorage.setItem('mh_lang', l); } catch (e) {}
}
function detectLang() {
  try { const s = localStorage.getItem('mh_lang'); if (LANGS[s]) return s; } catch (e) {}
  for (const n of navigator.languages || [navigator.language || 'en']) {
    const b = n.toLowerCase().split('-')[0];
    if (b === 'zh') return 'zh-Hant';
    if (b === 'in') return 'id';
    if (LANGS[b]) return b;
  }
  return 'en';
}
const tf = (k, o) => TX[k].replace(/\{(\w)\}/g, (_, c) => o[c]);
