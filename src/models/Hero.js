const { pool } = require('../config/database');

class Hero {
  // 获取所有英雄（包含属性和技能）
  static async getAll() {
    try {
      // 获取所有英雄基本信息
      const [heroes] = await pool.query(
        'SELECT * FROM heroes ORDER BY id ASC'
      );

      // 为每个英雄获取属性和技能
      const heroesWithDetails = await Promise.all(
        heroes.map(async (hero) => {
          // 获取属性
          const [stats] = await pool.query(
            'SELECT intelligence, memory, speed, persistence FROM hero_stats WHERE hero_id = ?',
            [hero.id]
          );

          // 获取技能
          const [skills] = await pool.query(
            'SELECT name, description, icon FROM hero_skills WHERE hero_id = ? ORDER BY skill_order ASC',
            [hero.id]
          );

          return {
            id: hero.id,
            name: hero.name,
            title: hero.title,
            description: hero.description,
            avatar: hero.avatar,
            icon: hero.icon,
            rarity: hero.rarity,
            bgColor: hero.bg_color,
            unlockLevel: hero.unlock_level,
            characterImage: hero.character_image,
            backgroundStory: hero.background_story,
            age: hero.age,
            personality: hero.personality,
            isCustom: Boolean(hero.is_custom),
            stats: stats[0] || {
              intelligence: 60,
              memory: 60,
              speed: 60,
              persistence: 60
            },
            skills: skills
          };
        })
      );

      return heroesWithDetails;
    } catch (error) {
      throw error;
    }
  }

  // 根据ID获取单个英雄
  static async getById(id) {
    try {
      const [heroes] = await pool.query(
        'SELECT * FROM heroes WHERE id = ?',
        [id]
      );

      if (heroes.length === 0) {
        return null;
      }

      const hero = heroes[0];

      // 获取属性
      const [stats] = await pool.query(
        'SELECT intelligence, memory, speed, persistence FROM hero_stats WHERE hero_id = ?',
        [hero.id]
      );

      // 获取技能
      const [skills] = await pool.query(
        'SELECT name, description, icon FROM hero_skills WHERE hero_id = ? ORDER BY skill_order ASC',
        [hero.id]
      );

      return {
        id: hero.id,
        name: hero.name,
        title: hero.title,
        description: hero.description,
        avatar: hero.avatar,
        icon: hero.icon,
        rarity: hero.rarity,
        bgColor: hero.bg_color,
        unlockLevel: hero.unlock_level,
        characterImage: hero.character_image,
        backgroundStory: hero.background_story,
        age: hero.age,
        personality: hero.personality,
        isCustom: Boolean(hero.is_custom),
        stats: stats[0] || {
          intelligence: 60,
          memory: 60,
          speed: 60,
          persistence: 60
        },
        skills: skills
      };
    } catch (error) {
      throw error;
    }
  }

  // 获取用户可用的英雄（根据等级）
  static async getAvailableForUser(userLevel) {
    try {
      const allHeroes = await this.getAll();
      return allHeroes.map(hero => ({
        ...hero,
        isLocked: hero.unlockLevel > userLevel
      }));
    } catch (error) {
      throw error;
    }
  }

  // 更新自定义英雄的属性
  static async updateCustomHeroStats(userId, stats) {
    try {
      const customHeroId = 2; // 自定义英雄的ID固定为2
      
      await pool.query(
        `UPDATE hero_stats 
         SET intelligence = ?, memory = ?, speed = ?, persistence = ?
         WHERE hero_id = ?`,
        [stats.intelligence, stats.memory, stats.speed, stats.persistence, customHeroId]
      );

      return await this.getById(customHeroId);
    } catch (error) {
      throw error;
    }
  }

  // 创建新英雄（管理员功能）
  static async create(heroData) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      // 插入英雄基本信息
      const [result] = await connection.query(
        `INSERT INTO heroes 
         (name, title, description, avatar, icon, rarity, bg_color, unlock_level, 
          character_image, background_story, age, personality, is_custom)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          heroData.name,
          heroData.title,
          heroData.description,
          heroData.avatar,
          heroData.icon,
          heroData.rarity,
          heroData.bgColor,
          heroData.unlockLevel,
          heroData.characterImage,
          heroData.backgroundStory,
          heroData.age,
          heroData.personality,
          heroData.isCustom || false
        ]
      );

      const heroId = result.insertId;

      // 插入英雄属性
      if (heroData.stats) {
        await connection.query(
          `INSERT INTO hero_stats (hero_id, intelligence, memory, speed, persistence)
           VALUES (?, ?, ?, ?, ?)`,
          [
            heroId,
            heroData.stats.intelligence,
            heroData.stats.memory,
            heroData.stats.speed,
            heroData.stats.persistence
          ]
        );
      }

      // 插入英雄技能
      if (heroData.skills && heroData.skills.length > 0) {
        for (let i = 0; i < heroData.skills.length; i++) {
          const skill = heroData.skills[i];
          await connection.query(
            `INSERT INTO hero_skills (hero_id, name, description, icon, skill_order)
             VALUES (?, ?, ?, ?, ?)`,
            [heroId, skill.name, skill.description, skill.icon, i + 1]
          );
        }
      }

      await connection.commit();
      return await this.getById(heroId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = Hero;

