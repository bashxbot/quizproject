export interface InstagramPostParams {
  imageUrl: string;
  caption: string;
  businessAccountId: string;
}

export async function generateInstagramAccessToken(): Promise<string> {
  const appId = process.env.INSTAGRAM_APP_ID;
  const appSecret = process.env.INSTAGRAM_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error("Instagram credentials not configured");
  }

  try {
    const tokenResponse = await fetch(
      `https://graph.instagram.com/oauth/access_token?client_id=${appId}&client_secret=${appSecret}&grant_type=client_credentials`,
      {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      }
    );

    const data = await tokenResponse.json() as { access_token: string; error?: any };

    if (data.error) {
      throw new Error(`Failed to generate token: ${data.error.message}`);
    }

    return data.access_token;
  } catch (error) {
    console.error("Instagram token generation error:", error);
    throw error;
  }
}

export async function postToInstagram(
  params: InstagramPostParams,
  onProgress?: (progress: number) => void
): Promise<{ postId: string; progress: number }> {
  const { imageUrl, caption, businessAccountId } = params;

  if (!businessAccountId) {
    throw new Error("Instagram Business Account ID is required");
  }

  try {
    onProgress?.(10);
    const accessToken = await generateInstagramAccessToken();
    onProgress?.(30);

    // Step 1: Create media container
    const containerResponse = await fetch(
      `https://graph.instagram.com/v18.0/${businessAccountId}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: imageUrl,
          caption: caption,
          access_token: accessToken,
        }),
      }
    );

    const containerData = await containerResponse.json() as { id?: string; error?: any };

    if (containerData.error) {
      throw new Error(`Failed to create media container: ${containerData.error.message}`);
    }

    if (!containerData.id) {
      throw new Error("No creation ID returned from Instagram API");
    }

    onProgress?.(60);
    const creationId = containerData.id;

    // Step 2: Publish the container
    const publishResponse = await fetch(
      `https://graph.instagram.com/v18.0/${businessAccountId}/media_publish`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: creationId,
          access_token: accessToken,
        }),
      }
    );

    const publishData = await publishResponse.json() as { id?: string; error?: any };

    if (publishData.error) {
      throw new Error(`Failed to publish: ${publishData.error.message}`);
    }

    if (!publishData.id) {
      throw new Error("No post ID returned from Instagram API");
    }

    onProgress?.(100);
    return { postId: publishData.id, progress: 100 };
  } catch (error) {
    console.error("Instagram posting error:", error);
    throw error;
  }
}
