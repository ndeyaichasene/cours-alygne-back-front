import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

export const COURSE_STATUS = ['BROUILLON', 'PUBLIE', 'ARCHIVE'] as const
export type CourseStatus = (typeof COURSE_STATUS)[number]

export const COURSE_CATEGORY = ['dev', 'data', 'other'] as const
export type CourseCategory = (typeof COURSE_CATEGORY)[number]

export class Course extends Model<
  InferAttributes<Course>,
  InferCreationAttributes<Course>
> {
  declare id: CreationOptional<string>
  declare title: string
  declare description: string | null
  declare teacherId: string
  declare status: CreationOptional<CourseStatus>
  declare category: CreationOptional<CourseCategory>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof Course {
    Course.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          allowNull: false,
          primaryKey: true,
        },

        title: {
          type: DataTypes.STRING(200),
          allowNull: false,
        },

        description: {
          type: DataTypes.TEXT,
          allowNull: true,
        },

        teacherId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'teacher_id',
          references: {
            model: 'users',
            key: 'id',
          },
        },

        status: {
          type: DataTypes.ENUM(...COURSE_STATUS),
          allowNull: false,
          defaultValue: 'BROUILLON',
        },

        category: {
          type: DataTypes.ENUM(...COURSE_CATEGORY),
          allowNull: false,
          defaultValue: 'other',
        },

        createdAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'created_at',
        },

        updatedAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'updated_at',
        },
      },
      {
        sequelize,
        tableName: 'courses',
        modelName: 'Course',
        underscored: true,
      },
    )

    return Course
  }

  toSafeJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      teacherId: this.teacherId,
      status: this.status,
      category: this.category,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}