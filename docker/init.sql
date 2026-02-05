-- Grant the kickstart user full privileges so Prisma can create shadow databases for migrations
GRANT ALL PRIVILEGES ON *.* TO 'kickstart'@'%';
FLUSH PRIVILEGES;
