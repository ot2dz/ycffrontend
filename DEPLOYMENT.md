# دليل نشر واجهة المستخدم على Docker في Linux

هذا الدليل يشرح خطوات نشر تطبيق React الخاص بواجهة المستخدم على خادم Linux باستخدام Docker.

## المتطلبات المسبقة

- خادم Linux (Ubuntu/Debian/CentOS/etc.)
- Docker مثبت على الخادم
- Docker Compose مثبت على الخادم
- وصول SSH إلى الخادم
- Git مثبت على الخادم (اختياري: إذا كنت تريد سحب الكود مباشرة من مستودع)

## خطوات النشر

### 1. تثبيت Docker و Docker Compose (إذا لم يكن مثبتًا بالفعل)

```bash
# تثبيت Docker على Ubuntu/Debian
sudo apt update
sudo apt install -y docker.io
sudo systemctl enable docker
sudo systemctl start docker

# تثبيت Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.23.3/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### 2. نقل ملفات المشروع إلى الخادم

يمكنك استخدام أحد الأساليب التالية:

**باستخدام Git (طريقة مفضلة):**
```bash
# على الخادم
git clone [رابط_المستودع]
cd [اسم_المجلد]/frontend
```

**أو باستخدام SCP:**
```bash
# من جهازك المحلي
scp -r frontend user@your-server-ip:/path/to/destination
```

### 3. تكوين متغيرات البيئة

تأكد من تعديل ملف `.env` ليناسب بيئة الإنتاج:

```bash
# على الخادم، قم بتعديل ملف .env
nano .env
```

تأكد من أن `REACT_APP_API_URL` يشير إلى عنوان URL للباك إند:

```
REACT_APP_API_URL=https://your-backend-url.com/
```

### 4. بناء وتشغيل الحاوية

```bash
# الانتقال إلى مجلد الفرونت إند
cd /path/to/frontend

# بناء الصورة وتشغيل الحاوية
sudo docker-compose up -d --build
```

### 5. التحقق من التشغيل

```bash
# التحقق من حالة الحاوية
sudo docker-compose ps

# عرض سجلات التطبيق
sudo docker-compose logs -f
```

الآن ستكون واجهة المستخدم متاحة على المنفذ 8081: http://your-server-ip:8081

## تكوين النطاق واستضافة الإنتاج

### 1. استخدام Nginx كوكيل عكسي (اختياري)

إذا كنت تستخدم خادم Nginx كوكيل عكسي على المضيف:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:8081;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 2. إعداد SSL باستخدام Certbot (موصى به)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## تكوين الشبكة مع الباك إند

إذا كنت تريد ربط الفرونت إند بنفس شبكة الباك إند، قم بإلغاء التعليق على الأجزاء ذات الصلة في ملف `docker-compose.yml` وتعديلها:

```yaml
networks:
  - app-network

networks:
  app-network:
    external: true
```

وتأكد من أن لديك نفس اسم الشبكة في ملف docker-compose.yml الخاص بالباك إند.

## تحديث التطبيق

عندما تحتاج إلى تحديث التطبيق:

```bash
# سحب أحدث الكود (إذا كنت تستخدم Git)
git pull

# إعادة بناء وتشغيل الحاويات
sudo docker-compose down
sudo docker-compose up -d --build
```

## استكشاف الأخطاء وإصلاحها

إذا واجهت مشاكل:

1. **التحقق من سجلات Docker:**
   ```bash
   sudo docker-compose logs -f
   ```

2. **الدخول إلى الحاوية:**
   ```bash
   sudo docker exec -it frontend_frontend_1 /bin/sh
   ```

3. **التحقق من تكوين Nginx:**
   ```bash
   # داخل الحاوية
   cat /etc/nginx/conf.d/default.conf
   ```

4. **التحقق من اتصال الشبكة:**
   ```bash
   sudo docker network ls
   sudo docker network inspect app-network
   ```

5. **التحقق من المنفذ:**
   ```bash
   # التحقق من أن المنفذ 8081 مفتوح ويعمل
   curl http://localhost:8081
   
   # التحقق من المنافذ المفتوحة
   sudo netstat -tulpn | grep 8081
   ```

## النسخ الاحتياطي

ليس هناك حاجة إلى نسخ احتياطي للمحتوى داخل الحاوية حيث أن الفرونت إند هو تطبيق ثابت، ولكن قد ترغب في الاحتفاظ بنسخة احتياطية من ملفات التكوين:

```bash
# نسخ ملفات التكوين احتياطيًا
sudo cp -r frontend /backup/frontend-configs-$(date +%Y%m%d)
``` 