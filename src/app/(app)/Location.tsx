import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";

export default function GPS() {
  const router = useRouter();
  const [location, setLocation] = useState(""); 

    const [error, setError] = useState("");

    const handleLocationChange = (text: string) => {
        setLocation(text);
    };

    const handleSubmit = () => {
        if (location.trim() === "") {
            setError("Lokasi tidak boleh kosong.");
            return;
        }
        

        router.push({
            pathname: "/(app)/camera",
            params: { location },
        });
    }


    return (    


        <View style={styles.container}>
            <Text style={styles.label}>Masukkan Lokasi:</Text>
            <TextInput
                style={styles.input}
                placeholder="Contoh: Jakarta, Indonesia"
                value={location}
                onChangeText={handleLocationChange}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Pressable style={styles.button} onPress={handleSubmit}>
                <Text style={styles.buttonText}>Lanjut</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
        backgroundColor: "#fffaf0",
    },
    label: {
        fontSize: 18,
        marginBottom: 10,
    },

    input: {
        width: "100%",
        height: 40,
        borderColor: "#ccc",
        borderWidth: 1,
        borderRadius: 5,
        paddingHorizontal: 10,
        marginBottom: 10,
    },
    error: {
        color: "red",
        marginBottom: 10,   
    },
    button: {
        backgroundColor: "#8b5e34",
        padding: 10,
        borderRadius: 5,
    },
    buttonText: {
        color: "#fff",
        fontSize: 16,
        textAlign: "center",
    },
});