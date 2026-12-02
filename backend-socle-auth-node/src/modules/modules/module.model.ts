import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

export class Module extends Model<
  InferAttributes<Module>,
  InferCreationAttributes<Module>
> {
  declare id: CreationOptional<string>
  declare title: string
  declare description: string | null
  declare position: number
  declare courseId: string
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof Module {
    Module.init(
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

        courseId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'course_id',
          references: {
            model: 'courses',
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
        tableName: 'modules',
        modelName: 'Module',
        underscored: true,
      },
    )

    return Module
  }

  toSafeJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      courseId: this.courseId,
      position: this.position,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}