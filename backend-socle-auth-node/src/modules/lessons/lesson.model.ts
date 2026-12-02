import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

export class Lesson extends Model<
  InferAttributes<Lesson>,
  InferCreationAttributes<Lesson>
> {
  declare id: CreationOptional<string>
  declare title: string
  declare content: string
  declare video_url: CreationOptional<string | null>
  declare position: number
  declare moduleId: string
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof Lesson {
    Lesson.init(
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

        content: {
          type: DataTypes.TEXT,
          allowNull: false,
        },

        video_url: {
          type: DataTypes.STRING(500),
          allowNull: true,
        },

        moduleId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'module_id',
          references: {
            model: 'modules',
            key: 'id',
          },
        },

        position: {
          type: DataTypes.INTEGER,
          allowNull: false,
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
        tableName: 'lessons',
        modelName: 'Lesson',
        underscored: true,
      },
    )

    return Lesson
  }

  toSafeJSON() {
    return {
      id: this.id,
      title: this.title,
      content: this.content,
      video_url: this.video_url,
      moduleId: this.moduleId,
      position: this.position,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}