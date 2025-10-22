const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  // 根据用户名查找用户
  static async findByUsername(username) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM users WHERE username = ?',
        [username]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // 根据邮箱查找用户
  static async findByEmail(email) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // 根据ID查找用户
  static async findById(id) {
    try {
      const [rows] = await pool.query(
        'SELECT id, username, email, level, exp, coins, selected_hero, created_at, updated_at FROM users WHERE id = ?',
        [id]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // 创建新用户
  static async create(userData) {
    const { username, email, password } = userData;
    
    try {
      // 加密密码
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // 插入用户
      const [result] = await pool.query(
        'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
        [username, email, hashedPassword]
      );

      // 获取新创建的用户
      const newUser = await this.findById(result.insertId);
      
      // 创建用户统计记录
      await pool.query(
        'INSERT INTO user_stats (user_id) VALUES (?)',
        [result.insertId]
      );

      return newUser;
    } catch (error) {
      throw error;
    }
  }

  // 验证密码
  static async verifyPassword(plainPassword, hashedPassword) {
    try {
      return await bcrypt.compare(plainPassword, hashedPassword);
    } catch (error) {
      throw error;
    }
  }

  // 更新用户信息
  static async update(id, updateData) {
    try {
      const allowedFields = ['level', 'exp', 'coins', 'selected_hero'];
      const updates = [];
      const values = [];

      // 只更新允许的字段
      for (const [key, value] of Object.entries(updateData)) {
        if (allowedFields.includes(key)) {
          updates.push(`${key} = ?`);
          values.push(value);
        }
      }

      if (updates.length === 0) {
        return null;
      }

      values.push(id);
      const query = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
      
      await pool.query(query, values);
      return await this.findById(id);
    } catch (error) {
      throw error;
    }
  }

  // 获取用户统计信息
  static async getStats(userId) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM user_stats WHERE user_id = ?',
        [userId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // 获取用户完整信息（包括统计）
  static async getFullProfile(userId) {
    try {
      const user = await this.findById(userId);
      if (!user) return null;

      const stats = await this.getStats(userId);
      
      return {
        ...user,
        stats: stats || {
          total_words_learned: 0,
          total_battles: 0,
          total_wins: 0,
          total_losses: 0,
          win_rate: 0,
          highest_combo: 0,
          total_play_time: 0
        }
      };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = User;

