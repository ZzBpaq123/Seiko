CREATE TABLE seiko_tags (
    id BIGINT PRIMARY KEY, name VARCHAR(64), slug VARCHAR(64), is_deleted INT DEFAULT 0,
    create_time TIMESTAMP, update_time TIMESTAMP, delete_time TIMESTAMP
);
CREATE TABLE seiko_post_tags (post_id BIGINT, tag_id BIGINT, create_time TIMESTAMP);
CREATE TABLE seiko_posts (
    id BIGINT PRIMARY KEY, slug VARCHAR(64), title VARCHAR(128), excerpt VARCHAR(255),
    content TEXT, author VARCHAR(64), cover VARCHAR(255), read_num INT DEFAULT 0,
    is_published BOOLEAN, publish_time TIMESTAMP, is_deleted INT DEFAULT 0,
    create_time TIMESTAMP, update_time TIMESTAMP, delete_time TIMESTAMP
);

INSERT INTO seiko_tags (id, name, is_deleted) VALUES
    (1, 'Java', 0), (2, '算法', 0), (3, 'React', 0), (4, '旧标签', 1);
INSERT INTO seiko_posts (id, slug, title, is_published, publish_time, is_deleted) VALUES
    (1, 'collections', 'Java 集合', TRUE, '2026-01-02 10:00:00', 0),
    (5, 'streams', 'Java Stream', TRUE, '2026-01-01 10:00:00', 0),
    (7, 'sorting', '排序算法', TRUE, '2026-01-03 10:00:00', 0),
    (8, 'draft', '草稿', FALSE, '2026-01-04 10:00:00', 0),
    (9, 'deleted', '已删除', TRUE, '2026-01-05 10:00:00', 1);
INSERT INTO seiko_post_tags (post_id, tag_id) VALUES
    (1, 1), (5, 1), (7, 2), (8, 1), (9, 1), (1, 4);
