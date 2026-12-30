from app.extensions import db
from app.models import User
from app.upgrade import add_missing_columns


def test_an_older_database_gets_new_columns_and_keeps_its_data(app):
    with app.app_context():
        with db.engine.begin() as connection:
            connection.exec_driver_sql("DROP INDEX ix_alerts_created")
            connection.exec_driver_sql("ALTER TABLE alerts DROP COLUMN note")
        add_missing_columns()
        columns = {column["name"] for column in db.inspect(db.engine).get_columns("alerts")}
        assert "note" in columns
        assert User.query.count() == 2
