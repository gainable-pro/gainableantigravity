import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verify } from "jsonwebtoken";
import { supabaseAdmin as supabase } from "@/lib/supabase-admin";
import { getJwtSecret } from "@/lib/jwt-secret";

const ALLOWED_FOLDERS = new Set(["uploads", "articles", "logos", "media", "marketing"]);

const ALLOWED_IMAGE_MIMES = new Set([
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
]);

const ALLOWED_DOC_MIMES = new Set(["application/pdf"]);

const ALLOWED_VIDEO_MIMES = new Set([
    "video/mp4",
    "video/webm",
    "video/quicktime",
]);

const ALLOWED_EXTENSIONS = new Set([
    "jpg",
    "jpeg",
    "png",
    "webp",
    "gif",
    "avif",
    "pdf",
    "mp4",
    "webm",
    "mov",
]);

const MAX_IMAGE_OR_DOC_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

async function hasValidSession(): Promise<boolean> {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get("auth_token")?.value;
        if (!token) return false;
        verify(token, getJwtSecret());
        return true;
    } catch {
        return false;
    }
}

export async function POST(req: Request) {
    try {
        const formData = await req.formData();
        const file = formData.get("file") as File;
        const rawFolder = (formData.get("folder") as string) || "uploads";
        const cleanFolder = rawFolder.replace(/[^a-zA-Z0-9_-]/g, "") || "uploads";
        const folder = ALLOWED_FOLDERS.has(cleanFolder) ? cleanFolder : "uploads";

        if (!file) {
            return NextResponse.json({ error: "No file received." }, { status: 400 });
        }

        // Non-default folders (articles, logos, media, marketing) require an authenticated session
        if (folder !== "uploads") {
            const isAuthenticated = await hasValidSession();
            if (!isAuthenticated) {
                return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
            }
        }

        // Validate file extension & MIME type (explicitly blocks SVG, HTML, JS, executables)
        let ext = file.name.split('.').pop()?.toLowerCase()?.replace(/[^a-z0-9]/g, '') || '';
        const mime = (file.type || "").toLowerCase();

        const isImage = ALLOWED_IMAGE_MIMES.has(mime);
        const isDoc = ALLOWED_DOC_MIMES.has(mime);
        const isVideo = ALLOWED_VIDEO_MIMES.has(mime);

        if ((!isImage && !isDoc && !isVideo) || !ALLOWED_EXTENSIONS.has(ext)) {
            return NextResponse.json(
                { error: "Format de fichier non autorisé (JPG, PNG, WEBP, PDF ou MP4/WEBM uniquement)." },
                { status: 400 }
            );
        }

        // Public quote form ("uploads") only needs images and PDFs
        if (folder === "uploads" && isVideo) {
            const isAuthenticated = await hasValidSession();
            if (!isAuthenticated) {
                return NextResponse.json({ error: "Format vidéo réservé à l'espace connecté." }, { status: 403 });
            }
        }

        // Enforce file size limits
        const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_OR_DOC_BYTES;
        if (file.size > maxBytes) {
            return NextResponse.json(
                { error: `Fichier trop volumineux (maximum ${isVideo ? "50 Mo" : "15 Mo"}).` },
                { status: 413 }
            );
        }

        if (ext === 'jpeg') ext = 'jpg';

        const fileType = (formData.get("type") as string) || "media";
        const entityName = (formData.get("entityName") as string) || "";
        const city = (formData.get("city") as string) || "";

        // Helper to slugify string
        const slugify = (str: string) => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

        let seoPrefix = "climatisation-gainable";
        if (fileType === "logo") {
            seoPrefix = `logo-installateur-climatisation-rge${entityName ? '-' + slugify(entityName) : ''}${city ? '-' + slugify(city) : ''}`;
        } else if (fileType === "article" || fileType === "blog") {
            seoPrefix = `installation-climatisation-gainable${entityName ? '-' + slugify(entityName) : ''}`;
        } else if (entityName) {
            seoPrefix = `${seoPrefix}-${slugify(entityName)}`;
        }

        const uniqueSuffix = `${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;
        const filename = `${seoPrefix}-${uniqueSuffix}.${ext}`;
        const filePath = `${folder}/${filename}`;

        const buffer = await file.arrayBuffer();

        // Upload to Supabase Storage (Bucket: 'gainable-assets')
        const { error } = await supabase
            .storage
            .from('gainable-assets')
            .upload(filePath, buffer, {
                contentType: mime,
                upsert: false
            });

        if (error) {
            console.error("Supabase Storage Error:", error);
            throw error;
        }

        // Get Public URL
        const { data: publicUrlData } = supabase
            .storage
            .from('gainable-assets')
            .getPublicUrl(filePath);

        return NextResponse.json({ url: publicUrlData.publicUrl });

    } catch (error: any) {
        console.error("Upload Error:", error);
        return NextResponse.json({
            error: "Upload failed."
        }, { status: 500 });
    }
}
