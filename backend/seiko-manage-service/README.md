# Seiko Manage Service

博客管理后端，默认端口 1003，提供原有 /api/manage/** 接口，包括登录注册、找回密码、内容管理、上传、统计、系统信息与操作日志。启动类为 com.seiko.manage.SeikoManageApplication。公开博客接口及阅读量定时回写由 [seiko-blog-service](../seiko-blog-service/README.md) 提供。

## 开发与构建

需要 JDK 21+、Maven 3.9+、MySQL 8 和 Redis 7。从仓库根目录执行：

    mvn -f backend/pom.xml -pl seiko-manage-service -am clean install
    mvn -f backend/pom.xml -pl seiko-manage-service spring-boot:run "-Dspring-boot.run.profiles=dev"

运行前配置 MYSQL_PASSWORD；Redis 开启认证时配置 REDIS_PASSWORD，邮件验证码需要 MAIL_USERNAME 和 MAIL_PASSWORD。Swagger UI：http://localhost:1003/swagger-ui.html，默认仅 dev 环境开启。

仅测试和打包：

    mvn -f backend/pom.xml -pl seiko-manage-service -am clean package

生产启动：

    java -jar backend/seiko-manage-service/target/seiko-manage-service-1.0.0.jar --spring.profiles.active=prod

## 与博客服务共享的数据

复用已有 seiko_blog 数据库。管理服务与博客服务共用 BLOG_MYSQL_DATABASE、Redis 地址和 REDIS_DATABASE，使内容写入后公开端的缓存同步失效。工作台使用独立的 MySQL 数据库，三个服务的 Redis 逻辑库默认均为 10。

两个服务的 BLOG_UPLOAD_PATH 应指向同一个绝对目录或共享挂载目录，默认 ./uploads 依赖各自的启动工作目录。管理服务返回当前管理域名下的 /uploads/** 完整上传 URL，并保留该静态资源映射；博客服务也继续提供 /uploads/**，兼容历史文件链接。生产环境使用独立域名时，同步配置博客前台的图片来源。数据库初始化、模型归属与完整环境变量说明见 [博客服务说明](../seiko-blog-service/README.md)。

## 管理服务专有配置

| 变量 | 说明 | 默认值 |
|------|------|--------|
| MANAGE_SERVER_PORT | 管理服务端口 | 1003 |
| MANAGE_CORS_ALLOWED_ORIGINS | 管理前台来源，以逗号分隔 | http://localhost:3003 |

本服务的配置前缀为 manage.*，包括 manage.cors、manage.security 和 manage.upload；数据源、Redis、邮件及上传目录仍沿用两服务共享的环境变量。迁移旧的 application-local.yml 时，将 blog.* 配置改为 manage.*。本机配置文件已加入 Git 忽略规则，凭据通过环境变量提供。

管理前台 seiko-manage-ui 的 NEXT_PUBLIC_API_BASE_URL 默认是 http://localhost:1003/api。已有 .env.local 中的旧 1002 地址需手动同步并重启前台。

鉴权保留原行为：登录、注册、登录检查及找回密码公开；登出、当前用户信息需要登录；其余管理接口需要 admin 角色。登录限流、验证码和异步操作日志均保留。管理服务不加载 /api/blog/** 控制器或阅读量回写任务。

## 三个服务的运行日志

管理员打开「系统管理 → 日志监控」即可切换管理、博客和工作台服务。页面每 5 秒刷新，也可暂停或手动刷新。每次最多读取当前日志文件末尾 64 KiB，按写入顺序展示最近 200 行以内的内容。

三个服务分别写入 `seiko-manage-service.log`、`seiko-blog-service.log` 和 `seiko-work-service.log`。开发环境默认使用当前用户目录下的 `.seiko/logs`，生产环境默认使用启动目录下的 `logs`。若服务使用不同的账号、启动目录或容器，可给三个服务设置 `SEIKO_LOG_DIR`，指向同一个共享日志目录。各服务需要能写入自己的日志，管理服务需要能读取三份日志。

已有独立日志路径的部署可以分别设置 `MANAGE_LOG_FILE`、`BLOG_LOG_FILE` 和 `WORK_LOG_FILE`。将对应的绝对路径提供给写入服务和管理服务即可。

## 缓存监控

管理员可在「系统管理 → 缓存监控」查看 Redis 指标，支持手动刷新和每 5 秒自动刷新。管理接口为 `GET /api/manage/cache/monitor`。

管理服务使用 `DBSIZE` 读取当前逻辑库的键数，使用 `INFO` 读取整个 Redis 实例的内存、命中、吞吐量及连接统计。Redis 账号需要这两个命令的执行权限。

页面中的「缓存键」通过 `GET /api/manage/cache/keys` 分批扫描当前逻辑库，支持按键名片段搜索。点击「加载更多」可继续浏览。管理员可从列表选择键，也可输入完整键名，确认后通过 `DELETE /api/manage/cache/key` 删除单个键。Redis 账号需要 `SCAN` 和 `UNLINK` 权限。

## 测试

    mvn -f backend/pom.xml -pl seiko-manage-service -am test

默认测试不连接 MySQL 或 Redis。专用环境中的应用上下文测试需显式开启：

    mvn -f backend/pom.xml -pl seiko-manage-service -am test "-Dmanage.integration.tests=true" "-Dspring.profiles.active=dev"
