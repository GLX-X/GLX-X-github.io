import { GoogleGenAI, Modality, GenerateContentResponse } from "@google/genai";

// --- DOM Element Selectors ---
const logoUpload = document.getElementById('logo-upload') as HTMLInputElement;
const logoPreview = document.getElementById('logo-preview') as HTMLImageElement;
const promptInput = document.getElementById('prompt-input') as HTMLTextAreaElement;
const getSuggestionBtn = document.getElementById('get-suggestion-btn') as HTMLButtonElement;
const suggestionText = document.getElementById('suggestion-text') as HTMLParagraphElement;
const useSuggestionBtn = document.getElementById('use-suggestion-btn') as HTMLButtonElement;
const styleInput = document.getElementById('style-input') as HTMLInputElement;
const getStyleBtn = document.getElementById('get-style-btn') as HTMLButtonElement;
const generateBtn = document.getElementById('generate-btn') as HTMLButtonElement;
const resultContainer = document.getElementById('result-container') as HTMLDivElement;
const loadingState = document.getElementById('loading-state') as HTMLDivElement;
const errorMessage = document.getElementById('error-message') as HTMLParagraphElement;
const resultImage = document.getElementById('result-image') as HTMLImageElement;
const posterNameInput = document.getElementById('poster-name-input') as HTMLInputElement;
const dateInput = document.getElementById('date-input') as HTMLInputElement;
const timeInput = document.getElementById('time-input') as HTMLInputElement;
const venueInput = document.getElementById('venue-input') as HTMLInputElement;
const extraInput = document.getElementById('extra-input') as HTMLInputElement;
const apiKeyInput = document.getElementById('api-key-input') as HTMLInputElement;


// --- State Variables ---
let logoFile: File | null = null;
let logoBase64: string | null = null;

/**
 * Gets a GoogleGenAI client instance.
 * It prioritizes a user-provided key from the input field,
 * otherwise falls back to the environment variable.
 * @returns An instance of GoogleGenAI.
 * @throws An error if no API key is available.
 */
const getAiClient = (): GoogleGenAI => {
    const customApiKey = apiKeyInput.value.trim();
    const apiKey = customApiKey || process.env.API_KEY;

    if (!apiKey) {
        throw new Error("API Key is missing. Please provide a custom key or configure the environment.");
    }
    return new GoogleGenAI({ apiKey });
};


/**
 * Converts a File/Blob object to a Base64 encoded string.
 * @param blob The file or blob to convert.
 * @returns A promise that resolves with the Base64 string.
 */
const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

/**
 * Toggles the loading state of a button.
 * @param button The button element.
 * @param isLoading True to show spinner, false to show text.
 */
const setButtonLoading = (button: HTMLButtonElement, isLoading: boolean) => {
    const spinner = button.querySelector('.spinner');
    const btnText = button.querySelector('.btn-text');
    button.disabled = isLoading;
    if (isLoading) {
        spinner?.classList.remove('hidden');
        btnText?.classList.add('hidden');
    } else {
        spinner?.classList.add('hidden');
        btnText?.classList.remove('hidden');
    }
};

/**
 * Creates a ripple effect on a button click.
 * @param event The click event.
 */
const createRipple = (event: MouseEvent) => {
    const button = event.currentTarget as HTMLElement;

    const circle = document.createElement("span");
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;

    const rect = button.getBoundingClientRect();

    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - rect.left - radius}px`;
    circle.style.top = `${event.clientY - rect.top - radius}px`;
    circle.classList.add("ripple");

    const existingRipple = button.querySelector(".ripple");
    if (existingRipple) {
      existingRipple.remove();
    }

    button.appendChild(circle);

    circle.addEventListener('animationend', () => {
        circle.remove();
    });
};


/**
 * Displays an error message in the UI.
 * @param message The error message to display.
 */
const displayError = (message: string) => {
    resultContainer.classList.remove('hidden');
    loadingState.classList.add('hidden');
    errorMessage.textContent = `Error: ${message}`;
    errorMessage.classList.remove('hidden');
    resultImage.classList.add('hidden');
};

/**
 * Handles the selection of a logo file.
 */
const handleLogoChange = async () => {
    if (logoUpload.files && logoUpload.files[0]) {
        logoFile = logoUpload.files[0];
        try {
            logoBase64 = await blobToBase64(logoFile);
            logoPreview.src = logoBase64;
            logoPreview.classList.remove('hidden');
        } catch (error) {
            console.error("Error reading file:", error);
            logoFile = null;
            logoBase64 = null;
            logoPreview.classList.add('hidden');
            displayError("Could not read the selected logo file.");
        }
    }
};

/**
 * Generates and displays a unique artistic style suggestion.
 */
const generateStyleSuggestion = async () => {
    getStyleBtn.disabled = true;
    try {
        const ai = getAiClient();
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: "Generate a single, unique, and creative artistic style for a poster. Combine concepts or be highly specific. Examples: 'Swiss Punk Typography', 'Neo-Brutalist with holographic foil accents', 'Japanese Ukiyo-e woodblock printing style, but with a cyberpunk theme'. Provide only the style name.",
            config: {
                systemInstruction: "You are an expert art historian and design critic. Your knowledge spans all visual styles, from classical to obscure contemporary movements.",
            }
        });
        styleInput.value = response.text.trim();
    } catch (error: any) {
        console.error("Style suggestion error:", error);
        displayError(error.message || "Could not generate style suggestion. Check your custom API key if provided.");
        styleInput.value = "Minimalist Retro"; // Fallback
    } finally {
        getStyleBtn.disabled = false;
    }
};

/**
 * Generates and displays a prompt suggestion.
 */
const generatePromptSuggestion = async () => {
    getSuggestionBtn.disabled = true;
    suggestionText.textContent = "Generating suggestion...";
    useSuggestionBtn.disabled = true;
    try {
        const ai = getAiClient();
        const currentUserPrompt = promptInput.value ? `The user is already thinking about: "${promptInput.value}".` : "The user has not provided any initial ideas.";
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: `Based on the user's current idea (${currentUserPrompt}), generate one new, detailed, and imaginative prompt for a poster for a cinematography or cultural event. The prompt should describe visual elements, color palettes, and the overall mood. Avoid clichés. The goal is to create a prompt that an AI image generator can use to create a truly unique and artistic poster.`,
            config: {
                systemInstruction: "You are a world-class creative director specializing in compelling posters for film festivals, art exhibitions, and cultural events. Your suggestions are always vivid, evocative, and inspiring for visual artists.",
            }
        });
        suggestionText.textContent = response.text.trim();
        useSuggestionBtn.disabled = false;
    } catch (error: any) {
        console.error("Prompt suggestion error:", error);
        displayError(error.message || "Could not generate prompt suggestion. Check your custom API key if provided.");
        suggestionText.textContent = "Could not generate a suggestion at this time.";
    } finally {
        getSuggestionBtn.disabled = false;
    }
};

/**
 * Uses the generated suggestion in the main prompt input.
 */
const useSuggestion = () => {
    promptInput.value = suggestionText.textContent || '';
};

/**
 * Main function to generate the poster.
 */
const generatePoster = async () => {
    if (!promptInput.value) {
        alert("Please enter a description for your poster.");
        return;
    }

    setButtonLoading(generateBtn, true);
    resultContainer.classList.remove('hidden');
    loadingState.classList.remove('hidden');
    errorMessage.classList.add('hidden');
    resultImage.classList.add('hidden');
    resultImage.src = '';

    try {
        const ai = getAiClient();
        const width = (document.getElementById('width-input') as HTMLInputElement).value;
        const height = (document.getElementById('height-input') as HTMLInputElement).value;
        
        let eventDetails = "";
        if (posterNameInput.value) eventDetails += `Event Name: ${posterNameInput.value}. `;
        if (dateInput.value) eventDetails += `Date: ${dateInput.value}. `;
        if (timeInput.value) eventDetails += `Time: ${timeInput.value}. `;
        if (venueInput.value) eventDetails += `Venue: ${venueInput.value}. `;
        if (extraInput.value) eventDetails += `Extra Info: ${extraInput.value}. `;

        const fullPrompt = `Generate a poster based on this description: "${promptInput.value}".
        ${eventDetails.length > 0 ? `The poster must include the following text details clearly visible: ${eventDetails}` : ''}
        Artistic Style: ${styleInput.value}.
        Poster Dimensions: ${width}x${height}px.`;

        const parts: any[] = [{ text: fullPrompt }];

        if (logoBase64 && logoFile) {
            parts.push({
                inlineData: {
                    data: logoBase64.split(',')[1],
                    mimeType: logoFile.type,
                },
            });
            parts[0].text += " The uploaded logo should be tastefully integrated into the design.";
        }
        
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });
        
        const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);

        if (imagePart?.inlineData) {
            const base64ImageData = imagePart.inlineData.data;
            const mimeType = imagePart.inlineData.mimeType;
            resultImage.src = `data:${mimeType};base64,${base64ImageData}`;
            resultImage.classList.remove('hidden');
            loadingState.classList.add('hidden');
        } else {
            throw new Error("No image was generated. The model might have refused the prompt.");
        }

    } catch (error: any) {
        console.error("Poster generation error:", error);
        displayError(error.message || "An unknown error occurred during poster generation. Check your custom API key if provided.");
    } finally {
        setButtonLoading(generateBtn, false);
    }
};


/**
 * Initializes the application, sets up the AI client and event listeners.
 */
const init = () => {
    // The previous check for process.env.API_KEY is removed to allow users
    // to use the app solely with a custom API key. Errors will be
    // caught and displayed when an action is performed without any key.

    // --- Event Listeners ---
    logoUpload.addEventListener('change', handleLogoChange);
    getStyleBtn.addEventListener('click', generateStyleSuggestion);
    getSuggestionBtn.addEventListener('click', generatePromptSuggestion);
    useSuggestionBtn.addEventListener('click', useSuggestion);
    generateBtn.addEventListener('click', generatePoster);
    
    const buttons = document.querySelectorAll('button, label.button');
    buttons.forEach(button => {
        button.addEventListener('click', createRipple as EventListener);
    });

    // Initial style suggestion
    generateStyleSuggestion();
};

// --- Start the application ---
init();