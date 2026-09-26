// scripts/seed-demo-world.mjs
const API_BASE = 'http://127.0.0.1:4000/api/v1';

async function req(path, method = 'GET', body = null, headers = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : null,
  });
  if (!res.ok) {
    const text = await res.text();
    console.error(`Request failed [${method} ${path}]: ${res.status} ${text}`);
    return null;
  }
  if (res.status === 204) return true;
  const json = await res.json();
  return json.data !== undefined ? json.data : json;
}

async function getWorldFresh(worldId) {
  return await req(`/worlds/${worldId}`);
}

async function main() {
  console.log('--- Cleaning or checking existing worlds ---');
  let worlds = await req('/worlds');
  let world = worlds?.find(w => w.name.includes('Amber Coast'));
  if (!world) {
    world = await req('/worlds', 'POST', {
      name: 'The Amber Coast (琥珀之滨)',
      description: '北境与南方商路交汇的风暴之海沿岸，三大领主家族与法师评议会共治的繁荣港邦与边境荒野。',
      genre: 'High Fantasy',
    });
  }
  const worldId = world.id;
  console.log('Using world:', world.name, worldId);

  // 实体列表
  const entities = await req(`/worlds/${worldId}/entities`);
  console.log('Existing entities count:', entities?.length ?? 0);
  const aldwin = entities.find(e => e.name.includes('奥德温'));
  const ilyra = entities.find(e => e.name.includes('伊瑟拉'));
  const kaelen = entities.find(e => e.name.includes('卡利安'));
  const elena = entities.find(e => e.name.includes('艾兰娜'));
  const houseVane = entities.find(e => e.name.includes('维恩公爵领'));
  const starCouncil = entities.find(e => e.name.includes('星辰'));
  const blacktideSyn = entities.find(e => e.name.includes('黑潮'));
  const whitefall = entities.find(e => e.name.includes('苍白要塞'));
  const astralSpire = entities.find(e => e.name.includes('星辉尖塔'));
  const krakenBay = entities.find(e => e.name.includes('海妖海湾'));

  // 关系类型
  const relTypes = await req(`/worlds/${worldId}/relation-types`);
  const leadRel = relTypes?.[0];
  const alliedRel = relTypes?.[1] || leadRel;
  const rivalRel = relTypes?.[2] || leadRel;

  console.log('Creating relations...');
  if (aldwin && houseVane && leadRel) {
    world = await getWorldFresh(worldId);
    await req(`/worlds/${worldId}/relations`, 'POST', {
      relationTypeId: leadRel.id,
      sourceEntityId: aldwin.id,
      targetEntityId: houseVane.id,
      description: '公爵执掌家族领地',
    }, { 'if-match': world.revision });
  }
  if (ilyra && starCouncil && leadRel) {
    world = await getWorldFresh(worldId);
    await req(`/worlds/${worldId}/relations`, 'POST', {
      relationTypeId: leadRel.id,
      sourceEntityId: ilyra.id,
      targetEntityId: starCouncil.id,
      description: '首席大法师主持日常',
    }, { 'if-match': world.revision });
  }
  if (houseVane && starCouncil && alliedRel) {
    world = await getWorldFresh(worldId);
    await req(`/worlds/${worldId}/relations`, 'POST', {
      relationTypeId: alliedRel.id,
      sourceEntityId: houseVane.id,
      targetEntityId: starCouncil.id,
      description: '签订以太同盟条约',
    }, { 'if-match': world.revision });
  }
  if (blacktideSyn && houseVane && rivalRel) {
    world = await getWorldFresh(worldId);
    await req(`/worlds/${worldId}/relations`, 'POST', {
      relationTypeId: rivalRel.id,
      sourceEntityId: blacktideSyn.id,
      targetEntityId: houseVane.id,
      description: '沿海走私与反走私对抗',
    }, { 'if-match': world.revision });
  }

  // 编年史事件
  console.log('Creating events...');
  world = await getWorldFresh(worldId);
  await req(`/worlds/${worldId}/events`, 'POST', {
    name: '破晓之盟签订 (Pact of Dawn)',
    eventType: 'political',
    startTick: '120',
    participantIds: [aldwin?.id, ilyra?.id].filter(Boolean),
    description: '维恩公爵与星辰评议会达成历史性和解，确立了城邦自治法与以太研究保护区。',
  }, { 'if-match': world.revision });

  world = await getWorldFresh(worldId);
  await req(`/worlds/${worldId}/events`, 'POST', {
    name: '星辉尖塔以太核心点火',
    eventType: 'magical',
    startTick: '180',
    participantIds: [ilyra?.id].filter(Boolean),
    description: '第一座人工以太谐振共鸣阵列在星辉尖塔顶端成功激发，照亮了整个海岸的夜空。',
  }, { 'if-match': world.revision });

  world = await getWorldFresh(worldId);
  await req(`/worlds/${worldId}/events`, 'POST', {
    name: '海妖海湾外洋防卫战',
    eventType: 'battle',
    startTick: '250',
    participantIds: [kaelen?.id, elena?.id].filter(Boolean),
    description: '深海狂潮袭击外港，卡利安船长率黑潮舰队与艾兰娜率领的誓约骑士团首次联合作战击退海怪。',
  }, { 'if-match': world.revision });

  // 地图
  console.log('Creating map...');
  world = await getWorldFresh(worldId);
  const map = await req(`/worlds/${worldId}/maps`, 'POST', {
    name: '琥珀之滨全境战略与领土图',
    width: 2400,
    height: 1600,
  }, { 'if-match': world.revision });

  if (map) {
    world = await getWorldFresh(worldId);
    const layer = await req(`/worlds/${worldId}/maps/${map.id}/layers`, 'POST', {
      name: '地标与城邦',
      kind: 'marker',
      visible: true,
      displayOrder: 1,
    }, { 'if-match': world.revision });

    if (layer && whitefall && astralSpire && krakenBay) {
      world = await getWorldFresh(worldId);
      await req(`/worlds/${worldId}/maps/${map.id}/features`, 'POST', {
        layerId: layer.id,
        name: '苍白要塞',
        kind: 'marker',
        entityId: whitefall.id,
        geometry: { type: 'Point', coordinates: [420, 360] },
      }, { 'if-match': world.revision });

      world = await getWorldFresh(worldId);
      await req(`/worlds/${worldId}/maps/${map.id}/features`, 'POST', {
        layerId: layer.id,
        name: '星辉尖塔',
        kind: 'marker',
        entityId: astralSpire.id,
        geometry: { type: 'Point', coordinates: [850, 280] },
      }, { 'if-match': world.revision });

      world = await getWorldFresh(worldId);
      await req(`/worlds/${worldId}/maps/${map.id}/features`, 'POST', {
        layerId: layer.id,
        name: '海妖海湾',
        kind: 'marker',
        entityId: krakenBay.id,
        geometry: { type: 'Point', coordinates: [1100, 720] },
      }, { 'if-match': world.revision });
    }
  }

  // 手稿与章节
  console.log('Creating manuscript works...');
  world = await getWorldFresh(worldId);
  const work = await req(`/worlds/${worldId}/works`, 'POST', {
    title: '《风暴将至》卷一：潮汐的低语',
    status: 'in_progress',
  }, { 'if-match': world.revision });

  if (work) {
    world = await getWorldFresh(worldId);
    const ch1 = await req(`/worlds/${worldId}/works/${work.id}/chapters`, 'POST', {
      title: '第一章：雾港暗涌',
      order: 1,
    }, { 'if-match': world.revision });

    if (ch1) {
      world = await getWorldFresh(worldId);
      await req(`/worlds/${worldId}/chapters/${ch1.id}/scenes`, 'POST', {
        title: '场景一：苍白要塞的渡鸦',
        povEntityId: elena?.id,
        locationId: whitefall?.id,
        worldTick: '312',
        participantIds: [elena?.id, aldwin?.id].filter(Boolean),
        summary: '暴风雨前夕，一封来自星辰评议会的急件打破了城堡的宁静。艾兰娜察觉父亲眼中闪过一丝罕见的忧虑。',
        content: '潮湿的海风穿过要塞高耸的花岗岩箭垛，发出宛如长笛悲鸣般的哨音。艾兰娜手按剑柄，快步穿过长廊……',
      }, { 'if-match': world.revision });

      world = await getWorldFresh(worldId);
      await req(`/worlds/${worldId}/chapters/${ch1.id}/scenes`, 'POST', {
        title: '场景二：走私船底的秘密货物',
        povEntityId: kaelen?.id,
        locationId: krakenBay?.id,
        worldTick: '314',
        participantIds: [kaelen?.id].filter(Boolean),
        summary: '卡利安船长在暗礁避难所开箱验视一批未加印鉴的封箱，发现里面竟是散发着幽蓝寒芒的深海以太原石。',
        content: '“这不是普通的货物，”水手长声音颤抖，“教会会把我们全送上绞刑架。”卡利安冷笑一声，拔出匕首挑开蜡封……',
      }, { 'if-match': world.revision });
    }
  }

  console.log('🎉 Seed successfully updated!');
}

main().catch(console.error);
