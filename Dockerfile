# استخدم صورة Node.js كمرحلة بناء
FROM node:18-alpine as build

# تحديد مجلد العمل داخل الحاوية
WORKDIR /app

# نسخ package.json وتثبيت التبعيات
COPY package*.json ./
RUN npm install

# نسخ باقي الملفات
COPY . .

# بناء التطبيق
RUN npm run build

# مرحلة التشغيل - استخدام صورة nginx للخدمة
FROM nginx:alpine

# نسخ ملفات البناء إلى مجلد nginx
COPY --from=build /app/build /usr/share/nginx/html

# نسخ ملف تكوين nginx المخصص (سنقوم بإنشائه لاحقًا)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# كشف المنفذ 80
EXPOSE 80

# بدء تشغيل nginx
CMD ["nginx", "-g", "daemon off;"]
