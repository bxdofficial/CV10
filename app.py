"""
Youssef Khamis Al-Assiuty Portfolio - Flask Backend
Full admin panel with SQLite database for managing all content
"""
import os
import json
import uuid
import sqlite3
import secrets
from datetime import datetime, timedelta
from functools import wraps

from flask import (
    Flask, render_template, request, redirect, url_for,
    flash, jsonify, send_from_directory, abort, g, session
)
from flask_login import (
    LoginManager, UserMixin, login_user, logout_user,
    login_required, current_user
)
from flask_wtf.csrf import CSRFProtect
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename

# ============================================================
# APP CONFIGURATION
# ============================================================
app = Flask(__name__, static_folder='static', template_folder='templates')
app.secret_key = os.environ.get('SECRET_KEY', secrets.token_hex(32))
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max upload
app.config['UPLOAD_FOLDER'] = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
app.config['WTF_CSRF_TIME_LIMIT'] = 3600

csrf = CSRFProtect(app)
login_manager = LoginManager(app)
login_manager.login_view = 'admin_login'

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp', 'pdf', 'svg'}
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'portfolio.db')

# ============================================================
# RATE LIMITING (simple in-memory)
# ============================================================
rate_limit_store = {}

def rate_limit(key_prefix, max_requests=5, window_seconds=60):
    """Simple rate limiting decorator"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            ip = request.remote_addr
            key = f"{key_prefix}:{ip}"
            now = datetime.now()

            if key in rate_limit_store:
                requests_list = rate_limit_store[key]
                # Clean old entries
                requests_list = [t for t in requests_list if now - t < timedelta(seconds=window_seconds)]
                rate_limit_store[key] = requests_list

                if len(requests_list) >= max_requests:
                    return jsonify({'success': False, 'message': 'Too many requests. Please try again later.'}), 429

            if key not in rate_limit_store:
                rate_limit_store[key] = []
            rate_limit_store[key].append(now)
            return f(*args, **kwargs)
        return decorated_function
    return decorator


# ============================================================
# DATABASE
# ============================================================
def get_db():
    if 'db' not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA journal_mode=WAL")
        g.db.execute("PRAGMA foreign_keys=ON")
    return g.db

@app.teardown_appcontext
def close_db(exception):
    db = g.pop('db', None)
    if db is not None:
        db.close()

def init_db():
    db = sqlite3.connect(DB_PATH)
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("PRAGMA foreign_keys=ON")

    db.executescript('''
        CREATE TABLE IF NOT EXISTS admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS site_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            long_description TEXT,
            category TEXT DEFAULT 'frontend',
            tags TEXT DEFAULT '[]',
            features TEXT DEFAULT '[]',
            image_url TEXT,
            live_url TEXT,
            github_url TEXT,
            sort_order INTEGER DEFAULT 0,
            is_visible INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS certificates (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            provider TEXT NOT NULL,
            provider_icon TEXT,
            provider_color TEXT DEFAULT '#6366f1',
            year TEXT,
            skills TEXT DEFAULT '[]',
            certificate_url TEXT,
            certificate_file TEXT,
            sort_order INTEGER DEFAULT 0,
            is_visible INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS testimonials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            author_name TEXT NOT NULL,
            author_title TEXT,
            author_company TEXT,
            author_image TEXT,
            text TEXT NOT NULL,
            rating INTEGER DEFAULT 5,
            is_visible INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS contact_submissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            service TEXT,
            budget TEXT,
            timeline TEXT,
            message TEXT NOT NULL,
            is_read INTEGER DEFAULT 0,
            ip_address TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS newsletter_subscribers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            is_active INTEGER DEFAULT 1,
            subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS cv_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            language TEXT NOT NULL,
            filename TEXT NOT NULL,
            original_name TEXT,
            uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    ''')

    # Insert default admin if not exists
    cursor = db.execute("SELECT COUNT(*) FROM admin_users")
    if cursor.fetchone()[0] == 0:
        db.execute(
            "INSERT INTO admin_users (username, password_hash) VALUES (?, ?)",
            ('admin', generate_password_hash('admin123'))
        )

    # Insert default settings
    default_settings = {
        'site_title': 'Youssef Khamis Al-Assiuty | Frontend Developer',
        'hero_name': 'Youssef Khamis',
        'hero_title': 'Frontend Developer',
        'hero_subtitle': 'Building modern, scalable, and interactive web experiences with clean code and a focus on performance and user delight.',
        'hero_badge': 'Available for opportunities',
        'stat_years': '3',
        'stat_projects': '0',
        'stat_clients': '0',
        'about_lead': 'Frontend Developer passionate about building modern, scalable, and interactive digital experiences using the latest technologies.',
        'about_text_1': 'I specialize in crafting elegant frontend solutions that not only work flawlessly but also delight users with their design and interactivity.',
        'about_text_2': 'My focus lies in React and TypeScript development, where I bring designs to life with clean, scalable code. I believe in the power of modern technologies to create exceptional user experiences.',
        'email': 'Yousef.Khames.Elasuoty@gmail.com',
        'location': 'Available Worldwide (Remote)',
        'availability': 'Open for freelance & part-time',
        'facebook_url': 'https://www.facebook.com/yousef.khames.mohamed',
        'instagram_url': 'https://www.instagram.com/yousef_khames_mohamed/',
        'tiktok_url': 'https://www.tiktok.com/@yousef_khames_elasuoty',
        'linkedin_url': 'https://www.linkedin.com/in/yousef-khames-1483153b5/',
        'github_url': '',
        'calendly_url': '',
        'currently_focused': 'Building scalable web applications & improving UX patterns',
        'currently_learning': 'Advanced React patterns & AI integration',
        'currently_building': 'Personal projects & open-source contributions',
        'meta_description': 'Frontend Developer specializing in React, TypeScript, and modern UI systems. Building scalable and interactive web experiences.',
        'og_image': '/static/og-image.png',
        'version': 'v2.0',
        'last_updated': datetime.now().strftime('%Y-%m-%d'),
    }

    for key, value in default_settings.items():
        db.execute(
            "INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)",
            (key, value)
        )

    db.commit()
    db.close()


# ============================================================
# USER MODEL
# ============================================================
class AdminUser(UserMixin):
    def __init__(self, id, username):
        self.id = id
        self.username = username

@login_manager.user_loader
def load_user(user_id):
    db = get_db()
    user = db.execute("SELECT * FROM admin_users WHERE id = ?", (user_id,)).fetchone()
    if user:
        return AdminUser(user['id'], user['username'])
    return None


# ============================================================
# HELPERS
# ============================================================
def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def get_settings():
    db = get_db()
    rows = db.execute("SELECT key, value FROM site_settings").fetchall()
    return {row['key']: row['value'] for row in rows}

def get_setting(key, default=''):
    db = get_db()
    row = db.execute("SELECT value FROM site_settings WHERE key = ?", (key,)).fetchone()
    return row['value'] if row else default

def save_upload(file, subfolder='projects'):
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        unique_name = f"{uuid.uuid4().hex[:8]}_{filename}"
        folder = os.path.join(app.config['UPLOAD_FOLDER'], subfolder)
        os.makedirs(folder, exist_ok=True)
        filepath = os.path.join(folder, unique_name)
        file.save(filepath)
        return f"/uploads/{subfolder}/{unique_name}"
    return None


# ============================================================
# SECURITY HEADERS
# ============================================================
@app.after_request
def add_security_headers(response):
    response.headers['X-Frame-Options'] = 'SAMEORIGIN'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-XSS-Protection'] = '1; mode=block'
    response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
    response.headers['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=()'
    if request.is_secure:
        response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'
    return response


# ============================================================
# PUBLIC ROUTES
# ============================================================
@app.route('/')
def index():
    settings = get_settings()
    db = get_db()

    projects = db.execute(
        "SELECT * FROM projects WHERE is_visible = 1 ORDER BY sort_order ASC, created_at DESC"
    ).fetchall()

    certificates = db.execute(
        "SELECT * FROM certificates WHERE is_visible = 1 ORDER BY sort_order ASC, created_at DESC"
    ).fetchall()

    testimonials = db.execute(
        "SELECT * FROM testimonials WHERE is_visible = 1 ORDER BY created_at DESC"
    ).fetchall()

    # Get CV files
    cv_en = db.execute("SELECT * FROM cv_files WHERE language = 'en' ORDER BY uploaded_at DESC LIMIT 1").fetchone()
    cv_ar = db.execute("SELECT * FROM cv_files WHERE language = 'ar' ORDER BY uploaded_at DESC LIMIT 1").fetchone()

    return render_template('index.html',
        settings=settings,
        projects=projects,
        certificates=certificates,
        testimonials=testimonials,
        cv_en=cv_en,
        cv_ar=cv_ar,
        now=datetime.now()
    )


@app.route('/uploads/<path:filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)


# ============================================================
# API ROUTES
# ============================================================
@app.route('/api/quote', methods=['POST'])
@rate_limit('quote', max_requests=3, window_seconds=300)
def api_quote():
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Invalid request'}), 400

    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    service = data.get('service', '').strip()
    budget = data.get('budget', '').strip()
    timeline = data.get('timeline', '').strip()
    message = data.get('message', '').strip()

    # Validation
    if not name or not email or not message:
        return jsonify({'success': False, 'message': 'Please fill in all required fields.'}), 400

    if len(name) > 100 or len(email) > 254 or len(message) > 2000:
        return jsonify({'success': False, 'message': 'Input too long.'}), 400

    import re
    if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email):
        return jsonify({'success': False, 'message': 'Invalid email address.'}), 400

    db = get_db()
    db.execute(
        "INSERT INTO contact_submissions (name, email, service, budget, timeline, message, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (name, email, service, budget, timeline, message, request.remote_addr)
    )
    db.commit()

    return jsonify({'success': True, 'message': 'Thank you! Your request has been sent successfully. I will get back to you soon.'})


@app.route('/api/newsletter', methods=['POST'])
@rate_limit('newsletter', max_requests=3, window_seconds=300)
def api_newsletter():
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Invalid request'}), 400

    email = data.get('email', '').strip()

    import re
    if not email or not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email):
        return jsonify({'success': False, 'message': 'Please enter a valid email address.'}), 400

    db = get_db()
    existing = db.execute("SELECT id FROM newsletter_subscribers WHERE email = ?", (email,)).fetchone()
    if existing:
        return jsonify({'success': True, 'message': 'You are already subscribed!'})

    db.execute("INSERT INTO newsletter_subscribers (email) VALUES (?)", (email,))
    db.commit()

    return jsonify({'success': True, 'message': 'Successfully subscribed! Thank you.'})


@app.route('/api/project/<int:project_id>')
def api_project_detail(project_id):
    db = get_db()
    project = db.execute("SELECT * FROM projects WHERE id = ? AND is_visible = 1", (project_id,)).fetchone()
    if not project:
        return jsonify({'success': False, 'message': 'Project not found'}), 404

    return jsonify({
        'success': True,
        'project': {
            'id': project['id'],
            'title': project['title'],
            'description': project['description'],
            'long_description': project['long_description'] or project['description'],
            'tags': json.loads(project['tags']) if project['tags'] else [],
            'features': json.loads(project['features']) if project['features'] else [],
            'image_url': project['image_url'],
            'live_url': project['live_url'],
            'github_url': project['github_url'],
            'category': project['category'],
        }
    })


# ============================================================
# SEO ROUTES
# ============================================================
@app.route('/sitemap.xml')
def sitemap():
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    xml += '  <url>\n'
    xml += '    <loc>https://yousefkhameselasuoty.pythonanywhere.com/</loc>\n'
    xml += f'    <lastmod>{datetime.now().strftime("%Y-%m-%d")}</lastmod>\n'
    xml += '    <changefreq>weekly</changefreq>\n'
    xml += '    <priority>1.0</priority>\n'
    xml += '  </url>\n'
    xml += '</urlset>'
    return xml, 200, {'Content-Type': 'application/xml'}

@app.route('/robots.txt')
def robots():
    txt = "User-agent: *\nAllow: /\nSitemap: https://yousefkhameselasuoty.pythonanywhere.com/sitemap.xml\n"
    return txt, 200, {'Content-Type': 'text/plain'}


# ============================================================
# ADMIN ROUTES
# ============================================================
@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    if current_user.is_authenticated:
        return redirect(url_for('admin_dashboard'))

    if request.method == 'POST':
        username = request.form.get('username', '')
        password = request.form.get('password', '')

        db = get_db()
        user = db.execute("SELECT * FROM admin_users WHERE username = ?", (username,)).fetchone()

        if user and check_password_hash(user['password_hash'], password):
            admin = AdminUser(user['id'], user['username'])
            login_user(admin, remember=True)
            return redirect(url_for('admin_dashboard'))
        else:
            flash('Invalid username or password', 'error')

    return render_template('admin/login.html')

@app.route('/admin/logout')
@login_required
def admin_logout():
    logout_user()
    return redirect(url_for('index'))

@app.route('/admin')
@login_required
def admin_dashboard():
    db = get_db()
    stats = {
        'projects': db.execute("SELECT COUNT(*) FROM projects").fetchone()[0],
        'certificates': db.execute("SELECT COUNT(*) FROM certificates").fetchone()[0],
        'testimonials': db.execute("SELECT COUNT(*) FROM testimonials").fetchone()[0],
        'submissions': db.execute("SELECT COUNT(*) FROM contact_submissions").fetchone()[0],
        'unread': db.execute("SELECT COUNT(*) FROM contact_submissions WHERE is_read = 0").fetchone()[0],
        'subscribers': db.execute("SELECT COUNT(*) FROM newsletter_subscribers WHERE is_active = 1").fetchone()[0],
    }
    recent_submissions = db.execute(
        "SELECT * FROM contact_submissions ORDER BY created_at DESC LIMIT 5"
    ).fetchall()
    return render_template('admin/dashboard.html', stats=stats, recent_submissions=recent_submissions)


# --- Settings ---
@app.route('/admin/settings', methods=['GET', 'POST'])
@login_required
def admin_settings():
    db = get_db()
    if request.method == 'POST':
        for key in request.form:
            if key != 'csrf_token':
                db.execute(
                    "INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) "
                    "ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = CURRENT_TIMESTAMP",
                    (key, request.form[key], request.form[key])
                )
        db.commit()
        flash('Settings saved successfully!', 'success')
        return redirect(url_for('admin_settings'))

    settings = get_settings()
    return render_template('admin/settings.html', settings=settings)


# --- Projects ---
@app.route('/admin/projects')
@login_required
def admin_projects():
    db = get_db()
    projects = db.execute("SELECT * FROM projects ORDER BY sort_order ASC, created_at DESC").fetchall()
    return render_template('admin/projects.html', projects=projects)

@app.route('/admin/projects/add', methods=['GET', 'POST'])
@login_required
def admin_project_add():
    if request.method == 'POST':
        image_url = None
        if 'image' in request.files:
            file = request.files['image']
            if file.filename:
                image_url = save_upload(file, 'projects')

        tags = [t.strip() for t in request.form.get('tags', '').split(',') if t.strip()]
        features = [f.strip() for f in request.form.get('features', '').split('\n') if f.strip()]

        db = get_db()
        db.execute(
            """INSERT INTO projects (title, description, long_description, category, tags, features,
               image_url, live_url, github_url, sort_order, is_visible) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                request.form['title'],
                request.form['description'],
                request.form.get('long_description', ''),
                request.form.get('category', 'frontend'),
                json.dumps(tags),
                json.dumps(features),
                image_url or request.form.get('image_url', ''),
                request.form.get('live_url', ''),
                request.form.get('github_url', ''),
                int(request.form.get('sort_order', 0)),
                1 if request.form.get('is_visible') else 0
            )
        )
        db.commit()
        flash('Project added successfully!', 'success')
        return redirect(url_for('admin_projects'))

    return render_template('admin/project_form.html', project=None)

@app.route('/admin/projects/edit/<int:id>', methods=['GET', 'POST'])
@login_required
def admin_project_edit(id):
    db = get_db()
    project = db.execute("SELECT * FROM projects WHERE id = ?", (id,)).fetchone()
    if not project:
        abort(404)

    if request.method == 'POST':
        image_url = project['image_url']
        if 'image' in request.files:
            file = request.files['image']
            if file.filename:
                image_url = save_upload(file, 'projects')

        tags = [t.strip() for t in request.form.get('tags', '').split(',') if t.strip()]
        features = [f.strip() for f in request.form.get('features', '').split('\n') if f.strip()]

        db.execute(
            """UPDATE projects SET title=?, description=?, long_description=?, category=?, tags=?, features=?,
               image_url=?, live_url=?, github_url=?, sort_order=?, is_visible=?, updated_at=CURRENT_TIMESTAMP WHERE id=?""",
            (
                request.form['title'],
                request.form['description'],
                request.form.get('long_description', ''),
                request.form.get('category', 'frontend'),
                json.dumps(tags),
                json.dumps(features),
                image_url or request.form.get('image_url', ''),
                request.form.get('live_url', ''),
                request.form.get('github_url', ''),
                int(request.form.get('sort_order', 0)),
                1 if request.form.get('is_visible') else 0,
                id
            )
        )
        db.commit()
        flash('Project updated successfully!', 'success')
        return redirect(url_for('admin_projects'))

    return render_template('admin/project_form.html', project=project)

@app.route('/admin/projects/delete/<int:id>', methods=['POST'])
@login_required
def admin_project_delete(id):
    db = get_db()
    db.execute("DELETE FROM projects WHERE id = ?", (id,))
    db.commit()
    flash('Project deleted.', 'success')
    return redirect(url_for('admin_projects'))


# --- Certificates ---
@app.route('/admin/certificates')
@login_required
def admin_certificates():
    db = get_db()
    certificates = db.execute("SELECT * FROM certificates ORDER BY sort_order ASC, created_at DESC").fetchall()
    return render_template('admin/certificates.html', certificates=certificates)

@app.route('/admin/certificates/add', methods=['GET', 'POST'])
@login_required
def admin_certificate_add():
    if request.method == 'POST':
        cert_file = None
        if 'certificate_file' in request.files:
            file = request.files['certificate_file']
            if file.filename:
                cert_file = save_upload(file, 'certificates')

        skills = [s.strip() for s in request.form.get('skills', '').split(',') if s.strip()]

        db = get_db()
        db.execute(
            """INSERT INTO certificates (title, provider, provider_icon, provider_color, year, skills,
               certificate_url, certificate_file, sort_order, is_visible) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                request.form['title'],
                request.form['provider'],
                request.form.get('provider_icon', 'fas fa-certificate'),
                request.form.get('provider_color', '#6366f1'),
                request.form.get('year', ''),
                json.dumps(skills),
                request.form.get('certificate_url', ''),
                cert_file,
                int(request.form.get('sort_order', 0)),
                1 if request.form.get('is_visible') else 0
            )
        )
        db.commit()
        flash('Certificate added successfully!', 'success')
        return redirect(url_for('admin_certificates'))

    return render_template('admin/certificate_form.html', certificate=None)

@app.route('/admin/certificates/edit/<int:id>', methods=['GET', 'POST'])
@login_required
def admin_certificate_edit(id):
    db = get_db()
    cert = db.execute("SELECT * FROM certificates WHERE id = ?", (id,)).fetchone()
    if not cert:
        abort(404)

    if request.method == 'POST':
        cert_file = cert['certificate_file']
        if 'certificate_file' in request.files:
            file = request.files['certificate_file']
            if file.filename:
                cert_file = save_upload(file, 'certificates')

        skills = [s.strip() for s in request.form.get('skills', '').split(',') if s.strip()]

        db.execute(
            """UPDATE certificates SET title=?, provider=?, provider_icon=?, provider_color=?, year=?, skills=?,
               certificate_url=?, certificate_file=?, sort_order=?, is_visible=? WHERE id=?""",
            (
                request.form['title'],
                request.form['provider'],
                request.form.get('provider_icon', 'fas fa-certificate'),
                request.form.get('provider_color', '#6366f1'),
                request.form.get('year', ''),
                json.dumps(skills),
                request.form.get('certificate_url', ''),
                cert_file,
                int(request.form.get('sort_order', 0)),
                1 if request.form.get('is_visible') else 0,
                id
            )
        )
        db.commit()
        flash('Certificate updated successfully!', 'success')
        return redirect(url_for('admin_certificates'))

    return render_template('admin/certificate_form.html', certificate=cert)

@app.route('/admin/certificates/delete/<int:id>', methods=['POST'])
@login_required
def admin_certificate_delete(id):
    db = get_db()
    db.execute("DELETE FROM certificates WHERE id = ?", (id,))
    db.commit()
    flash('Certificate deleted.', 'success')
    return redirect(url_for('admin_certificates'))


# --- Testimonials ---
@app.route('/admin/testimonials')
@login_required
def admin_testimonials():
    db = get_db()
    testimonials = db.execute("SELECT * FROM testimonials ORDER BY created_at DESC").fetchall()
    return render_template('admin/testimonials.html', testimonials=testimonials)

@app.route('/admin/testimonials/add', methods=['GET', 'POST'])
@login_required
def admin_testimonial_add():
    if request.method == 'POST':
        db = get_db()
        db.execute(
            """INSERT INTO testimonials (author_name, author_title, author_company, text, rating, is_visible)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                request.form['author_name'],
                request.form.get('author_title', ''),
                request.form.get('author_company', ''),
                request.form['text'],
                int(request.form.get('rating', 5)),
                1 if request.form.get('is_visible') else 0
            )
        )
        db.commit()
        flash('Testimonial added!', 'success')
        return redirect(url_for('admin_testimonials'))

    return render_template('admin/testimonial_form.html', testimonial=None)

@app.route('/admin/testimonials/edit/<int:id>', methods=['GET', 'POST'])
@login_required
def admin_testimonial_edit(id):
    db = get_db()
    testimonial = db.execute("SELECT * FROM testimonials WHERE id = ?", (id,)).fetchone()
    if not testimonial:
        abort(404)

    if request.method == 'POST':
        db.execute(
            """UPDATE testimonials SET author_name=?, author_title=?, author_company=?, text=?, rating=?, is_visible=? WHERE id=?""",
            (
                request.form['author_name'],
                request.form.get('author_title', ''),
                request.form.get('author_company', ''),
                request.form['text'],
                int(request.form.get('rating', 5)),
                1 if request.form.get('is_visible') else 0,
                id
            )
        )
        db.commit()
        flash('Testimonial updated!', 'success')
        return redirect(url_for('admin_testimonials'))

    return render_template('admin/testimonial_form.html', testimonial=testimonial)

@app.route('/admin/testimonials/delete/<int:id>', methods=['POST'])
@login_required
def admin_testimonial_delete(id):
    db = get_db()
    db.execute("DELETE FROM testimonials WHERE id = ?", (id,))
    db.commit()
    flash('Testimonial deleted.', 'success')
    return redirect(url_for('admin_testimonials'))


# --- CV Management ---
@app.route('/admin/cv', methods=['GET', 'POST'])
@login_required
def admin_cv():
    db = get_db()
    if request.method == 'POST':
        lang = request.form.get('language', 'en')
        if 'cv_file' in request.files:
            file = request.files['cv_file']
            if file.filename:
                filepath = save_upload(file, 'cv')
                if filepath:
                    db.execute(
                        "INSERT INTO cv_files (language, filename, original_name) VALUES (?, ?, ?)",
                        (lang, filepath, file.filename)
                    )
                    db.commit()
                    flash(f'CV ({lang.upper()}) uploaded successfully!', 'success')

        return redirect(url_for('admin_cv'))

    cv_en = db.execute("SELECT * FROM cv_files WHERE language = 'en' ORDER BY uploaded_at DESC LIMIT 1").fetchone()
    cv_ar = db.execute("SELECT * FROM cv_files WHERE language = 'ar' ORDER BY uploaded_at DESC LIMIT 1").fetchone()
    return render_template('admin/cv.html', cv_en=cv_en, cv_ar=cv_ar)


# --- Contact Submissions ---
@app.route('/admin/submissions')
@login_required
def admin_submissions():
    db = get_db()
    submissions = db.execute("SELECT * FROM contact_submissions ORDER BY created_at DESC").fetchall()
    # Mark all as read
    db.execute("UPDATE contact_submissions SET is_read = 1 WHERE is_read = 0")
    db.commit()
    return render_template('admin/submissions.html', submissions=submissions)

@app.route('/admin/submissions/delete/<int:id>', methods=['POST'])
@login_required
def admin_submission_delete(id):
    db = get_db()
    db.execute("DELETE FROM contact_submissions WHERE id = ?", (id,))
    db.commit()
    flash('Submission deleted.', 'success')
    return redirect(url_for('admin_submissions'))


# --- Newsletter Subscribers ---
@app.route('/admin/subscribers')
@login_required
def admin_subscribers():
    db = get_db()
    subscribers = db.execute("SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC").fetchall()
    return render_template('admin/subscribers.html', subscribers=subscribers)


# --- Change Password ---
@app.route('/admin/password', methods=['GET', 'POST'])
@login_required
def admin_change_password():
    if request.method == 'POST':
        current = request.form.get('current_password', '')
        new = request.form.get('new_password', '')
        confirm = request.form.get('confirm_password', '')

        db = get_db()
        user = db.execute("SELECT * FROM admin_users WHERE id = ?", (current_user.id,)).fetchone()

        if not check_password_hash(user['password_hash'], current):
            flash('Current password is incorrect.', 'error')
        elif len(new) < 6:
            flash('New password must be at least 6 characters.', 'error')
        elif new != confirm:
            flash('Passwords do not match.', 'error')
        else:
            db.execute(
                "UPDATE admin_users SET password_hash = ? WHERE id = ?",
                (generate_password_hash(new), current_user.id)
            )
            db.commit()
            flash('Password changed successfully!', 'success')
            return redirect(url_for('admin_dashboard'))

    return render_template('admin/password.html')


# ============================================================
# ERROR HANDLERS
# ============================================================
@app.errorhandler(404)
def page_not_found(e):
    return render_template('404.html'), 404

@app.errorhandler(500)
def internal_error(e):
    return render_template('404.html', error_code=500, error_message="Something went wrong on our end."), 500


# ============================================================
# TEMPLATE FILTERS
# ============================================================
@app.template_filter('fromjson')
def fromjson_filter(s):
    try:
        return json.loads(s) if s else []
    except (json.JSONDecodeError, TypeError):
        return []

@app.template_filter('timeago')
def timeago_filter(dt_str):
    try:
        dt = datetime.fromisoformat(str(dt_str))
        diff = datetime.now() - dt
        if diff.days > 30:
            return dt.strftime('%b %d, %Y')
        elif diff.days > 0:
            return f"{diff.days}d ago"
        elif diff.seconds > 3600:
            return f"{diff.seconds // 3600}h ago"
        else:
            return f"{diff.seconds // 60}m ago"
    except:
        return str(dt_str)


# ============================================================
# INIT
# ============================================================
init_db()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
