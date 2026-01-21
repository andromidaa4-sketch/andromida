import { supabase } from '../supabase/client';

export interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

/**
 * Upload a file to Supabase Storage (proofs bucket)
 * @param file - The file to upload
 * @param taskId - The task ID for file naming
 * @returns Upload result with URL or error
 */
export async function uploadProof(
  file: File,
  taskId: string
): Promise<UploadResult> {
  try {
    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return {
        success: false,
        error: 'File size must be less than 10MB',
      };
    }

    // Validate file type
    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    
    if (!allowedTypes.includes(file.type)) {
      return {
        success: false,
        error: 'Invalid file type. Please upload an image or PDF.',
      };
    }

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return {
        success: false,
        error: 'User not authenticated',
      };
    }

    // Create unique file name: taskId_userId_timestamp.extension
    const fileExt = file.name.split('.').pop();
    const timestamp = Date.now();
    const fileName = `${taskId}_${user.id}_${timestamp}.${fileExt}`;

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('proofs')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false, // Don't overwrite existing files
      });

    if (uploadError) {
      if (uploadError.message.includes('already exists')) {
        return {
          success: false,
          error: 'A file with this name already exists. Please try again.',
        };
      }
      return {
        success: false,
        error: uploadError.message || 'Upload failed',
      };
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('proofs')
      .getPublicUrl(fileName);

    return {
      success: true,
      url: publicUrl,
    };
  } catch (error: any) {
    console.error('Upload error:', error);
    return {
      success: false,
      error: error.message || 'An unexpected error occurred',
    };
  }
}

/**
 * Delete a proof file from Supabase Storage
 * @param filePath - The file path or URL to delete
 */
export async function deleteProof(filePath: string): Promise<boolean> {
  try {
    // Extract file name from URL if it's a full URL
    const fileName = filePath.includes('/') 
      ? filePath.split('/').pop()?.split('?')[0] || filePath
      : filePath;

    const { error } = await supabase.storage
      .from('proofs')
      .remove([fileName]);

    if (error) {
      console.error('Delete error:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Delete error:', error);
    return false;
  }
}

/**
 * Get file size in human-readable format
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}
