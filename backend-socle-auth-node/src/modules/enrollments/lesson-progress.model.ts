import {
  DataTypes, Model, type CreationOptional, type InferAttributes,
  type InferCreationAttributes, type Sequelize,
} from 'sequelize'

export class LessonProgress extends Model<InferAttributes<LessonProgress>, InferCreationAttributes<LessonProgress>> {
  declare id: CreationOptional<string>
  declare enrollmentId: string
  declare lessonId: string
  declare completed: CreationOptional<boolean>
  declare completedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof LessonProgress {
    LessonProgress.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, allowNull: false, primaryKey: true },
      enrollmentId: {
        type: DataTypes.UUID, allowNull: false, field: 'enrollment_id',
        references: { model: 'enrollments', key: 'id' },
      },
      lessonId: {
        type: DataTypes.UUID, allowNull: false, field: 'lesson_id',
        references: { model: 'lessons', key: 'id' },
      },
      completed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, {
      sequelize, modelName: 'LessonProgress', tableName: 'lesson_progress', underscored: true,
      indexes: [{
        unique: true, name: 'lesson_progress_enrollment_lesson_unique',
        fields: ['enrollment_id', 'lesson_id'],
      }],
    })
    return LessonProgress
  }

  toSafeJSON() {
    return {
      id: this.id, enrollmentId: this.enrollmentId, lessonId: this.lessonId,
      completed: this.completed, completed_at: this.completedAt,
      created_at: this.createdAt, updated_at: this.updatedAt,
    }
  }
}