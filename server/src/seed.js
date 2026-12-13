// 种子数据模块:仅在 users 表为空时灌入(保证重复启动不重复写库)
// 内容:管理账号 + 8 条非遗(id 1~8 固定)+ 图集素材 + 2 条轮播 + 6 条留言
'use strict';

const bcrypt = require('bcryptjs');
const db = require('./db');

// 8 条非遗种子:顺序与 id 固定对应(契约 00 §4),views 取 100-2000 内随机值
const HERITAGE_SEED = [
  {
    id: 1,
    title: '中国剪纸',
    category: '民间美术',
    province: '河北',
    era: '明清',
    level: '国家级',
    summary: '中国剪纸是用剪刀或刻刀在纸上剪刻花纹的民间艺术,2009年入选人类非物质文化遗产代表作名录。',
    cover: '/static/images/cover-paper-cut.webp',
    views: 1287,
  },
  {
    id: 2,
    title: '京剧',
    category: '传统戏剧',
    province: '北京',
    era: '明清',
    level: '国家级',
    summary: '京剧集唱念做打于一身,被誉为"国剧",2010年列入人类非物质文化遗产代表作名录。',
    cover: '/static/images/cover-peking-opera.webp',
    views: 1653,
  },
  {
    id: 3,
    title: '皮影戏',
    category: '传统戏剧',
    province: '陕西',
    era: '汉唐',
    level: '国家级',
    summary: '皮影戏以兽皮雕镂影人、借灯光投影表演,被誉为"最早的电影",2011年入选人类非遗名录。',
    cover: '/static/images/cover-shadow-puppet.webp',
    views: 866,
  },
  {
    id: 4,
    title: '苏绣',
    category: '民间美术',
    province: '江苏',
    era: '明清',
    level: '国家级',
    summary: '苏绣以"精细雅洁"著称,针法细腻、色彩文雅,居中国四大名绣之首,为国家级非遗。',
    cover: '/static/images/cover-suzhou-embroidery.webp',
    views: 1422,
  },
  {
    id: 5,
    title: '龙泉青瓷',
    category: '传统技艺',
    province: '浙江',
    era: '宋元',
    level: '国家级',
    summary: '龙泉青瓷"青如玉、明如镜、声如磬",其传统烧制技艺是全球唯一入选人类非遗的陶瓷类项目。',
    cover: '/static/images/cover-longquan-celadon.webp',
    views: 951,
  },
  {
    id: 6,
    title: '端午节',
    category: '民俗',
    province: '湖北',
    era: '先秦',
    level: '国家级',
    summary: '端午节是中国首个入选人类非遗的传统节日,赛龙舟、包粽子、挂艾草的习俗传承两千余年。',
    cover: '/static/images/cover-dragon-boat.webp',
    views: 1789,
  },
  {
    id: 7,
    title: '二十四节气',
    category: '民俗',
    province: '全国',
    era: '传承至今',
    level: '国家级',
    summary: '二十四节气是中国古人观察太阳周年运动形成的时间知识体系,被誉为"中国的第五大发明"。',
    cover: '/static/images/cover-solar-terms.webp',
    views: 1092,
  },
  {
    id: 8,
    title: '昆曲',
    category: '传统戏剧',
    province: '江苏',
    era: '明清',
    level: '人类非遗',
    summary: '昆曲发源于江苏昆山,唱腔婉转的水磨调享有"百戏之祖"之誉,2001年入选人类非遗。',
    cover: '/static/images/cover-kunqu-opera.webp',
    views: 634,
  },
];

// 详情正文:3-4 段,覆盖历史渊源、技艺特点、传承现状,纯文本以 \n 分段
const HERITAGE_CONTENT = {
  1: [
    '剪纸是中国最古老的民间艺术之一,早在一千五百年前的南北朝时期,新疆吐鲁番阿斯塔那古墓就出土过团花剪纸实物。纸张普及之后,剪纸逐渐融入春节、婚嫁等民俗生活,窗花、喜花、礼花各有讲究,一把剪刀就是一整套创作工具。',
    '河北蔚县剪纸以"阴刻为主、重彩点染"独树一帜:先用刻刀在宣纸上刻出轮廓,再以品色点染,成品鲜艳透亮。蔚县刻纸艺人讲究"以刀代笔",一幅复杂的戏出人物要刻数千刀,线条细如发丝却根根不断。',
    '如今剪纸已走进课堂与展厅,蔚县、扬州、佛山等地的代表性传承人通过非遗工坊、研学课程与短视频持续带徒授艺,让这门指尖上的艺术在数字时代焕发新的生机。',
  ].join('\n'),
  2: [
    '京剧形成于清代道光年间的北京,由"四大徽班"进京后融合徽调、汉调,并吸收昆曲、秦腔的部分剧目、曲调和表演方法而成,至今已有近两百年历史,是中国影响最大的戏曲剧种。',
    '京剧表演讲究"四功五法",唱念做打与手眼身法步环环相扣;角色分为生、旦、净、丑四大行当,脸谱勾画以红忠、白奸、黑正、黄勇的程式传递人物性格;西皮、二黄两大声腔一个高亢明快,一个深沉凝重。',
    '从梅兰芳蓄须明志的艺术风骨,到今天青年演员的直播开嗓,京剧通过戏曲进校园、驻场演出与数字化传播不断培养新观众,生旦净丑的舞台魅力仍在延续。',
  ].join('\n'),
  3: [
    '皮影戏相传起源于西汉:汉武帝思念故去的李夫人,方士以皮影假现其容姿,被视为皮影戏最早的雏形;至宋代已是市井常见的演出形式,《东京梦华录》中对影戏班社多有记载。',
    '陕西华县皮影选用上等牛皮,经刮毛、浆皮、雕刻、敷彩、缀结等二十余道工序制成,影人五官镂空、通天透亮,一个精细影人往往要下三千余刀;演出时五人一班,"一口叙说千古事,双手对舞百万兵"。',
    '如今华县皮影雕镂技艺与碗碗腔演唱均已列入国家级非遗名录,老艺人带着影箱进校园、上直播,让灯影里的悲欢离合继续映在幕布之上。',
  ].join('\n'),
  4: [
    '苏绣发源于苏州吴县一带,早在两千多年前的春秋时期,吴地已有"绣衣而豹裘"的记载;明清时期苏州绣庄林立,城里形成绣品一条街,"绣市"之名远播全国。',
    '苏绣以图案秀丽、色彩文雅、针法灵活、绣工精细见长,"平、齐、细、密、匀、顺、和、光"八字诀贯穿始终;双面绣更能做到正反两面图案同样精美,代表作品《猫》毛丝蓬松、双目传神,被视为苏绣技艺的巅峰。',
    '今天苏州镇湖"刺绣小镇"聚集了数千位绣娘,新一代传承人把苏绣与现代设计、数字展陈相结合,让千年针尖艺术走进日常生活。',
  ].join('\n'),
  5: [
    '龙泉青瓷始于三国两晋,兴盛于宋元。北宋龙泉窑创烧粉青、梅子青釉色,把中国青瓷工艺推向巅峰;产品经海上丝绸之路远销亚、非、欧各地,成为最早的大宗外销瓷器之一。',
    '龙泉青瓷讲究"青如玉、明如镜、声如磬":哥窑开片金丝铁线、古朴典雅,弟窑粉青、梅子青温润如玉;胎釉配方与多次施釉、高温烧成的工艺要诀,是历代窑工口传心授的核心机密。',
    '2009年,龙泉青瓷传统烧制技艺入选人类非物质文化遗产代表作名录,是迄今全球唯一入选的陶瓷类项目;当代窑口在复原古法的同时开发茶器、文房等新品,青色依旧温润如初。',
  ].join('\n'),
  6: [
    '端午节起源于先秦时期吴越地区的图腾祭祀与夏季驱瘟避疫习俗,后与纪念爱国诗人屈原的传说融合,在每年农历五月初五举行,是中国最重要的传统节日之一。',
    '节日习俗丰富多样:江河之上龙舟竞渡、鼓声震天;家家户户包粽子、挂艾草菖蒲、佩香囊、系五彩绳;湖北秭归的"屈原故里端午"还保留着游江招魂、骚坛诗会等古老仪式,层层递进的都是对家国的深情。',
    '2009年端午节成为中国首个入选人类非物质文化遗产代表作名录的节日;如今龙舟赛事已成为国际性体育文化活动,粽香艾香里满是乡愁与文化认同。',
  ].join('\n'),
  7: [
    '二十四节气形成于先秦,至汉代《太初历》正式确立。古人通过土圭测日影确定冬至、夏至,再把太阳周年运动轨迹均分为二十四段,用来指导农事、安排生活,是中华文明独特的時間知识体系。',
    '从立春"咬春"吃春饼,到冬至阖家吃饺子,节气早已融入中国人的饮食、农事、养生与民俗;"春雨惊春清谷天,夏满芒夏暑相连"的节气歌,至今仍在田间地头传唱。',
    '2016年,二十四节气列入人类非物质文化遗产代表作名录;今天它仍在指导农业生产,并借助数字展陈、节气文创走进年轻人的生活,古老智慧焕发新彩。',
  ].join('\n'),
  8: [
    '昆曲发源于元末明初的江苏昆山,经魏良辅改良声腔为"水磨调"、梁辰鱼创作《浣纱记》搬上舞台后风行全国;明代中叶至清代中叶独霸剧坛两百余年,被后世尊为"百戏之祖"。',
    '昆曲曲调婉转细腻、笛箫相和,唱词"一字数转";表演载歌载舞、程式严谨,《牡丹亭》《长生殿》《桃花扇》等经典剧目文词典雅,是中国古典戏剧美学的集大成者,京剧、越剧等诸多剧种都曾从昆曲汲取养分。',
    '2001年,昆曲入选首批人类非物质文化遗产代表作名录;青春版《牡丹亭》等新编演出让古老的水磨调重新赢得年轻观众的掌声,园林版实景演出更成为江南文化名片。',
  ].join('\n'),
};

// 图集素材:每条非遗 2-3 条;剪纸(id=1)附讲解音频,昆曲(id=8)附介绍视频
// url 均引用契约 02 §6 约定的既有素材路径(文件由素材流程生成)
const MEDIA_SEED = [
  { heritage_id: 1, type: 'image', title: '剪纸窗花特写', url: '/static/images/cover-paper-cut.webp', sort: 1 },
  { heritage_id: 1, type: 'image', title: '首页轮播 · 国潮纹样', url: '/static/images/banner-1.webp', sort: 2 },
  { heritage_id: 1, type: 'audio', title: '数字讲解员 · 中国剪纸', url: '/static/audio/narr-1.mp3', sort: 3 },
  { heritage_id: 2, type: 'image', title: '京剧脸谱', url: '/static/images/cover-peking-opera.webp', sort: 1 },
  { heritage_id: 2, type: 'image', title: '首页轮播 · 水墨江南', url: '/static/images/banner-2.webp', sort: 2 },
  { heritage_id: 3, type: 'image', title: '皮影影人', url: '/static/images/cover-shadow-puppet.webp', sort: 1 },
  { heritage_id: 3, type: 'image', title: '首页轮播 · 国潮纹样', url: '/static/images/banner-1.webp', sort: 2 },
  { heritage_id: 4, type: 'image', title: '苏绣双面绣', url: '/static/images/cover-suzhou-embroidery.webp', sort: 1 },
  { heritage_id: 4, type: 'image', title: '首页轮播 · 水墨江南', url: '/static/images/banner-2.webp', sort: 2 },
  { heritage_id: 5, type: 'image', title: '梅子青釉瓷瓶', url: '/static/images/cover-longquan-celadon.webp', sort: 1 },
  { heritage_id: 5, type: 'image', title: '首页轮播 · 国潮纹样', url: '/static/images/banner-1.webp', sort: 2 },
  { heritage_id: 6, type: 'image', title: '龙舟竞渡', url: '/static/images/cover-dragon-boat.webp', sort: 1 },
  { heritage_id: 6, type: 'image', title: '首页轮播 · 水墨江南', url: '/static/images/banner-2.webp', sort: 2 },
  { heritage_id: 7, type: 'image', title: '节气物候', url: '/static/images/cover-solar-terms.webp', sort: 1 },
  { heritage_id: 7, type: 'image', title: '首页轮播 · 国潮纹样', url: '/static/images/banner-1.webp', sort: 2 },
  { heritage_id: 8, type: 'image', title: '昆曲扮相', url: '/static/images/cover-kunqu-opera.webp', sort: 1 },
  { heritage_id: 8, type: 'image', title: '首页轮播 · 水墨江南', url: '/static/images/banner-2.webp', sort: 2 },
  { heritage_id: 8, type: 'video', title: '昆曲介绍短片', url: '/static/video/intro.mp4', sort: 3 },
];

// 轮播种子:2 条已上架
const BANNER_SEED = [
  { title: '非遗里的中国年', image: '/static/images/banner-1.webp', link: '/pages/detail/detail?id=1', sort: 1, status: 'published' },
  { title: '水墨江南·纸鸢飞', image: '/static/images/banner-2.webp', link: '/pages/detail/detail?id=4', sort: 2, status: 'published' },
];

// 留言种子:heritage 1/2/3 各 2 条,共 6 条(2 条待审、3 条通过、1 条驳回)
// created_at 用 SQL 表达式错开天数,更接近真实数据
const COMMENT_SEED = [
  { heritage_id: 1, nickname: '江南小满', content: '带孩子看了剪纸展,窗花太精美了,孩子盯着一幅喜鹊登梅看了好久,回程路上一直说要学剪纸!', status: 'approved', days_ago: 3 },
  { heritage_id: 1, nickname: '路过的旅人', content: '请问馆里的剪纸体验课怎么预约呀?想周末带女朋友一起去体验。', status: 'pending', days_ago: 1 },
  { heritage_id: 2, nickname: '戏迷老张', content: '生旦净丑、唱念做打,京剧的美是刻在骨子里的,这个数字化展馆做得真用心。', status: 'approved', days_ago: 5 },
  { heritage_id: 2, nickname: '贝壳风铃', content: '门票免费领取,加微信 ABC12345 送文创大礼包,速来!', status: 'rejected', days_ago: 2 },
  { heritage_id: 3, nickname: '皮影新手', content: '第一次近距离看皮影,艺人手指翻飞的那一下真的震撼到了,幕布后的功夫太深了。', status: 'approved', days_ago: 4 },
  { heritage_id: 3, nickname: '糖霜饼干', content: '希望能多上线一些皮影人偶雕刻的幕后视频,想看看一张牛皮是怎么变成影人的。', status: 'pending', days_ago: 0 },
];

// 灌入种子:users 表为空才执行,全部操作放在事务里保证原子性
function seedIfEmpty() {
  const row = db.prepare('SELECT COUNT(*) AS c FROM users').get();
  if (row.c > 0) {
    console.log('[seed] 数据已存在,跳过种子灌入');
    return false;
  }

  db.exec('BEGIN');
  try {
    // 1) 管理账号:密码 bcrypt 哈希入库,绝不明文存储
    db.prepare(
      'INSERT INTO users (username, password_hash, nickname, role) VALUES (?, ?, ?, ?)'
    ).run('admin', bcrypt.hashSync('admin123', 10), '管理员', 'admin');

    // 2) 8 条非遗:id 固定 1~8,sort 与 id 一致保证展示顺序稳定
    const insertHeritage = db.prepare(`
      INSERT INTO heritage (id, title, category, province, era, level, summary, content, cover, views, status, sort)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)
    `);
    HERITAGE_SEED.forEach((item, index) => {
      insertHeritage.run(
        item.id,
        item.title,
        item.category,
        item.province,
        item.era,
        item.level,
        item.summary,
        HERITAGE_CONTENT[item.id],
        item.cover,
        item.views,
        index + 1
      );
    });

    // 3) 图集素材
    const insertMedia = db.prepare(`
      INSERT INTO heritage_media (heritage_id, type, title, url, sort)
      VALUES (?, ?, ?, ?, ?)
    `);
    MEDIA_SEED.forEach((m) => insertMedia.run(m.heritage_id, m.type, m.title, m.url, m.sort));

    // 4) 轮播
    const insertBanner = db.prepare(`
      INSERT INTO banners (title, image, link, sort, status)
      VALUES (?, ?, ?, ?, ?)
    `);
    BANNER_SEED.forEach((b) => insertBanner.run(b.title, b.image, b.link, b.sort, b.status));

    // 5) 留言(昵称/内容已是可信种子文本,created_at 用表达式错开天数)
    const insertComment = db.prepare(`
      INSERT INTO comments (heritage_id, nickname, content, status, created_at)
      VALUES (?, ?, ?, ?, datetime('now', 'localtime', ?))
    `);
    COMMENT_SEED.forEach((c) => {
      insertComment.run(c.heritage_id, c.nickname, c.content, c.status, `-${c.days_ago} day`);
    });

    db.exec('COMMIT');
    console.log('[seed] 种子数据灌入完成:1 个管理员、8 条非遗、18 条图集、2 条轮播、6 条留言');
    return true;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = { seedIfEmpty };
