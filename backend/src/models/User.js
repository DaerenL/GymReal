/**
 * User model (represents data structure, not database operations)
 */
export class User {
  constructor(data) {
    this.id = data.id
    this.email = data.email
    this.username = data.username
    this.displayName = data.displayName
    this.bio = data.bio
    this.avatarUrl = data.avatarUrl
    this.isPrivate = data.isPrivate
    this.createdAt = data.createdAt
    this.updatedAt = data.updatedAt
  }

  /**
   * Create User instance from database row
   * @param {Object} row - Database row
   * @returns {User}
   */
  static fromRow(row) {
    return new User({
      id: row.userId,
      email: row.email,
      username: row.username,
      displayName: row.displayName,
      bio: row.bio,
      avatarUrl: row.avatarUrl,
      isPrivate: row.isPrivate,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    })
  }

  /**
   * Convert to JSON
   * @returns {Object}
   */
  toJSON() {
    return {
      id: this.id,
      email: this.email,
      username: this.username,
      displayName: this.displayName,
      bio: this.bio,
      avatarUrl: this.avatarUrl,
      isPrivate: this.isPrivate,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    }
  }
}

