package com.chessvision.ai.data.database

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Delete
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "saved_games")
data class SavedGameEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val pgn: String,
    val fen: String,
    val openingName: String,
    val ecoCode: String,
    val playerColor: String,
    val result: String,
    val createdAtMillis: Long = System.currentTimeMillis()
)

@Dao
interface SavedGameDao {
    @Query("SELECT * FROM saved_games ORDER BY createdAtMillis DESC")
    fun observeAll(): Flow<List<SavedGameEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(game: SavedGameEntity): Long

    @Delete
    suspend fun delete(game: SavedGameEntity)

    @Query("DELETE FROM saved_games")
    suspend fun clearAll()
}

@Database(entities = [SavedGameEntity::class], version = 1, exportSchema = false)
abstract class GameDatabase : RoomDatabase() {
    abstract fun savedGameDao(): SavedGameDao

    companion object {
        @Volatile
        private var INSTANCE: GameDatabase? = null

        fun getInstance(context: Context): GameDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    GameDatabase::class.java,
                    "chessvision_games.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
