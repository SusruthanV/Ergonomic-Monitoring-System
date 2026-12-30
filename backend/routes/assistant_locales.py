from routes.assistant_locales_data import _fmt, _grade


def no_data_hint(language: str) -> str:
    if language == "ml":
        return (
            "നിങ്ങൾക്കായി ഇതുവരെ വിശകലന ഡാറ്റ ലഭ്യമല്ല. **Analysis** പേജിൽ ഒരു സെഷൻ "
            "ആരംഭിച്ച് (ക്യാമറ ആക്സസ് അനുവദിച്ച്) നിങ്ങളുടെ പോസ്ച്ചർ, കണ്ണടയ്ക്കൽ നിരക്ക്, "
            "രോഗസാധ്യതാ സ്കോറുകൾ എന്നിവയെക്കുറിച്ച് ഞാൻ വിശദീകരിക്കും."
        )
    return (
        "मेरे पास अभी आपका कोई विश्लेषण डेटा नहीं है। **Analysis** पेज पर एक सत्र शुरू करें "
        "(कैमरा एक्सेस की अनुमति दें) और मैं आपके पोस्चर, पलक झपकने की दर और रोग-जोखिम स्कोर "
        "समझा सकूँगा।"
    )


def reply_greeting(language: str, user_name: str, ctx: dict) -> str:
    first_name = (user_name or "").split(" ")[0]
    latest = ctx.get("latest")
    if language == "ml":
        name = first_name or "സുഹൃത്തേ"
        text = (
            f"നമസ്കാരം {name}! ഞാൻ **എർഗോഗാർഡ് AI** ആണ്, നിങ്ങളുടെ എർഗണോമിക് ആരോഗ്യ സഹായി. "
            "വിശകലന സ്കോറുകൾ, പോസ്ച്ചർ, കണ്ണടയ്ക്കൽ പ്രവണതകൾ, രോഗസാധ്യതകൾ, വ്യായാമങ്ങൾ, "
            "സമീപത്തുള്ള കൺസൾട്ടേഷനുകൾ എന്നിവയിൽ ഞാൻ സഹായിക്കും."
        )
        if latest:
            overall = latest["overall"]
            text += (
                f"\n\nനിങ്ങളുടെ ഏറ്റവും പുതിയ മൊത്തം സ്കോർ **{_fmt(overall)} / 100** ആണ് "
                f"(ഗ്രേഡ് {_grade(overall)})."
            )
        else:
            text += "\n\n" + no_data_hint(language)
        return text

    name = first_name or "दोस्त"
    text = (
        f"नमस्ते {name}! मैं **एर्गोगार्ड AI** हूँ, आपका एर्गोनोमिक स्वास्थ्य सहायक। "
        "मैं आपके विश्लेषण स्कोर, पोस्चर और पलक झपकने के रुझान, जोखिम स्कोर, व्यायाम और "
        "आस-पास के परामर्श में मदद कर सकता हूँ।"
    )
    if latest:
        overall = latest["overall"]
        text += (
            f"\n\nआपका नवीनतम कुल स्कोर **{_fmt(overall)} / 100** है "
            f"(ग्रेड {_grade(overall)})।"
        )
    else:
        text += "\n\n" + no_data_hint(language)
    return text


def reply_summary(language: str, ctx: dict) -> str:
    latest = ctx.get("latest")
    if not latest:
        return no_data_hint(language)
    overall = latest["overall"]
    avg = ctx.get("averages")
    trend = ctx.get("trend")

    if language == "ml":
        text = (
            "**ഏറ്റവും പുതിയ വിശകലന അവലോകനം**\n"
            f"- **മൊത്തം സ്കോർ:** {_fmt(overall)} / 100 (ഗ്രേഡ് {_grade(overall)})\n"
            f"- **പോസ്ച്ചർ:** {_fmt(latest['posture'])} / 100\n"
            f"- **കണ്ണടയ്ക്കൽ:** {_fmt(latest['eye_blink'])} / 100\n"
            f"- **രോഗസാധ്യതാ സുരക്ഷാ സ്കോർ:** {_fmt(latest['disease_risk'])} / 100 (കൂടുതൽ നല്ലത്)\n"
            f"- **സെഷൻ ദൈർഘ്യം:** {_fmt(latest['duration'])} മിനിറ്റ്"
        )
        if avg and avg["count"] > 1:
            text += (
                f"\n\nനിങ്ങളുടെ അവസാന **{avg['count']} സെഷനുകളിലായി** ശരാശരി മൊത്തം സ്കോർ "
                f"**{_fmt(avg['overall'])}** ആണ് (പോസ്ച്ചർ {_fmt(avg['posture'])}, "
                f"കണ്ണടയ്ക്കൽ {_fmt(avg['eye_blink'])})."
            )
        if trend:
            if trend["direction"] == "improving":
                text += f"\n\nസന്തോഷകരമായ കാര്യം — നിങ്ങളുടെ മൊത്തം സ്കോർ {trend['delta']:+.1f} പോയിന്റ് **ഉയർന്നുകൊണ്ടിരിക്കുന്നു**."
            elif trend["direction"] == "declining":
                text += f"\n\nനിങ്ങളുടെ മൊത്തം സ്കോർ {trend['delta']:+.1f} പോയിന്റ് **താഴ്ന്നുകൊണ്ടിരിക്കുന്നു**. നമുക്ക് ഇത് മെച്ചപ്പെടുത്താം — പോസ്ച്ചർ അല്ലെങ്കിൽ സെറ്റപ്പ് നിർദ്ദേശങ്ങൾ ചോദിക്കുക."
            else:
                text += "\n\nനിങ്ങളുടെ മൊത്തം സ്കോർ അടുത്തിടെ ഏകദേശം **സ്ഥിരമായി** നിലനിൽക്കുന്നു."
        return text

    text = (
        "**नवीनतम विश्लेषण स्नैपशॉट**\n"
        f"- **कुल स्कोर:** {_fmt(overall)} / 100 (ग्रेड {_grade(overall)})\n"
        f"- **पोस्चर:** {_fmt(latest['posture'])} / 100\n"
        f"- **पलक झपकना:** {_fmt(latest['eye_blink'])} / 100\n"
        f"- **रोग-जोखिम सुरक्षा स्कोर:** {_fmt(latest['disease_risk'])} / 100 (अधिक बेहतर)\n"
        f"- **सत्र अवधि:** {_fmt(latest['duration'])} मिनट"
    )
    if avg and avg["count"] > 1:
        text += (
            f"\n\nआपके पिछले **{avg['count']} सत्रों** में औसत कुल स्कोर **{_fmt(avg['overall'])}** "
            f"है (पोस्चर {_fmt(avg['posture'])}, पलक झपकना {_fmt(avg['eye_blink'])})।"
        )
    if trend:
        if trend["direction"] == "improving":
            text += f"\n\nअच्छी खबर — आपका कुल स्कोर {trend['delta']:+.1f} अंकों से **सुधर रहा है**।"
        elif trend["direction"] == "declining":
            text += f"\n\nआपका कुल स्कोर {trend['delta']:+.1f} अंकों से **गिर रहा है**। आइए इसे सुधारें — पोस्चर या सेटअप सुझाव पूछें।"
        else:
            text += "\n\nआपका कुल स्कोर हाल में लगभग **स्थिर** रहा है।"
    return text


def reply_posture(language: str, ctx: dict) -> str:
    posture = ctx.get("posture")
    latest = ctx.get("latest")
    if language == "ml":
        text = ""
        if posture:
            text += (
                "**നിങ്ങളുടെ ഏറ്റവും പുതിയ പോസ്ച്ചർ കോണുകൾ**\n"
                f"- കഴുത്ത്: {_fmt(posture['neck'], 0)}° (ലക്ഷ്യം 30°-ൽ താഴെ)\n"
                f"- തോളുകൾ: {_fmt(posture['shoulder'], 0)}° (ലക്ഷ്യം 25°-ൽ താഴെ)\n"
                f"- നട്ടെല്ല്: {_fmt(posture['spine'], 0)}° (ലക്ഷ്യം 15°-ൽ താഴെ)\n"
                f"- പോസ്ച്ചർ സ്കോർ: **{_fmt(latest['posture']) if latest else 'N/A'} / 100**\n\n"
            )
        elif latest:
            text += f"നിങ്ങളുടെ ഏറ്റവും പുതിയ പോസ്ച്ചർ സ്കോർ **{_fmt(latest['posture'])} / 100** ആണ്.\n\n"
        else:
            text += no_data_hint(language) + "\n\n"
        text += (
            "**പെട്ടെന്നുള്ള പോസ്ച്ചർ പരിശോധന**\n"
            "- മോണിറ്ററിന്റെ മുകൾഭാഗം കണ്ണിന്റെ നിരപ്പിൽ അല്ലെങ്കിൽ അൽപം താഴെ, ഒരു കൈ നീളം അകലത്തിൽ വയ്ക്കുക.\n"
            "- ചെവികൾ തോളിന് മുകളിലായി, തോളുകൾ അയച്ച്, കൈമുട്ടുകൾ ഏകദേശം 90°-ൽ ഇരിക്കുക.\n"
            "- രണ്ട് കാലുകളും നിലത്ത് പരന്ന് വയ്ക്കുക, അരക്കെട്ടിന് പിന്തുണ നൽകുക.\n"
            "- ഓരോ 30-45 മിനിറ്റിലും 2-3 മിനിറ്റ് എഴുന്നേറ്റ് നടക്കുക — ഒരേ ഇരിപ്പ് ഒഴിവാക്കുക.\n"
            "- Exercises പേജിലെ **Chin Tucks**, **Neck Tilts & Stretches** വ്യായാമങ്ങൾ പരീക്ഷിക്കുക."
        )
        return text

    text = ""
    if posture:
        text += (
            "**आपके नवीनतम पोस्चर कोण**\n"
            f"- गर्दन: {_fmt(posture['neck'], 0)}° (लक्ष्य 30° से कम)\n"
            f"- कंधे: {_fmt(posture['shoulder'], 0)}° (लक्ष्य 25° से कम)\n"
            f"- रीढ़: {_fmt(posture['spine'], 0)}° (लक्ष्य 15° से कम)\n"
            f"- पोस्चर स्कोर: **{_fmt(latest['posture']) if latest else 'N/A'} / 100**\n\n"
        )
    elif latest:
        text += f"आपका नवीनतम पोस्चर स्कोर **{_fmt(latest['posture'])} / 100** है।\n\n"
    else:
        text += no_data_hint(language) + "\n\n"
    text += (
        "**त्वरित पोस्चर जाँच सूची**\n"
        "- मॉनिटर का ऊपरी भाग आँख के स्तर पर या उससे थोड़ा नीचे, लगभग एक हाथ की दूरी पर रखें।\n"
        "- कान कंधों के ऊपर, कंधे ढीले और कोहनियाँ लगभग 90° पर रखें।\n"
        "- दोनों पैर ज़मीन पर सपाट रखें और कमर को सहारा दें।\n"
        "- हर 30-45 मिनट में 2-3 मिनट उठकर चलें — एक ही मुद्रा में न बैठे रहें।\n"
        "- Exercises पेज पर **Chin Tucks** और **Neck Tilts & Stretches** व्यायाम करें।"
    )
    return text


def reply_eye(language: str, ctx: dict) -> str:
    blink = ctx.get("blink_rate")
    latest = ctx.get("latest")
    if language == "ml":
        text = ""
        if blink is not None:
            if blink < 12:
                status = "സാധാരണ 12-20 തവണ/മിനിറ്റ് പരിധിയേക്കാൾ കുറവ്"
            elif blink <= 25:
                status = "സാധാരണ പരിധിയിൽ"
            else:
                status = "സാധാരണയേക്കാൾ കൂടുതൽ"
            text += f"നിങ്ങളുടെ ഏറ്റവും പുതിയ കണ്ണടയ്ക്കൽ നിരക്ക് **{_fmt(blink)} തവണ/മിനിറ്റ്** ആണ് — {status}.\n"
            if latest:
                text += f"നിങ്ങളുടെ കണ്ണടയ്ക്കൽ സ്കോർ **{_fmt(latest['eye_blink'])} / 100** ആണ്.\n"
            text += "\n"
        else:
            text += no_data_hint(language) + "\n\n"
        text += (
            "**ഡിജിറ്റൽ കണ്ണിന് ക്ഷീണം കുറയ്ക്കാനുള്ള നിർദ്ദേശങ്ങൾ**\n"
            "- **20-20-20 നിയമം** പാലിക്കുക: ഓരോ 20 മിനിറ്റിലും 20 അടി അകലെയുള്ള ഒന്ന് 20 സെക്കൻഡ് നോക്കുക.\n"
            "- പൂർണ്ണമായി കണ്ണടയ്ക്കുക — സ്ക്രീനിൽ നോക്കുമ്പോൾ പലരും പകുതിയോളം കുറവ് മാത്രമാണ് കണ്ണടയ്ക്കുന്നത്.\n"
            "- സ്ക്രീൻ 50-70 സെ.മീ അകലെ, മുകൾഭാഗം കണ്ണിന് അൽപം താഴെയായി വയ്ക്കുക.\n"
            "- ഗ്ലെയർ കുറയ്ക്കുക, സ്ക്രീൻ തെളിച്ചം മുറിയുടെ വെളിച്ചത്തിന് അനുസരിച്ച് ക്രമീകരിക്കുക, എഴുത്ത് വലുപ്പം സുഖകരമാക്കുക.\n"
            "- **Exercises** പേജിലെ കണ്ണ് വ്യായാമങ്ങൾ പരീക്ഷിക്കുക. തുടർച്ചയായ വരൾച്ച, വേദന അല്ലെങ്കിൽ കാഴ്ച മാറ്റങ്ങൾ ഉണ്ടെങ്കിൽ നേത്രരോഗവിദഗ്ദ്ധനെ കാണുക."
        )
        return text

    text = ""
    if blink is not None:
        if blink < 12:
            status = "सामान्य 12-20 बार/मिनट सीमा से कम"
        elif blink <= 25:
            status = "सामान्य सीमा में"
        else:
            status = "सामान्य से अधिक"
        text += f"आपकी नवीनतम पलक झपकने की दर **{_fmt(blink)} बार/मिनट** है — {status}।\n"
        if latest:
            text += f"आपका पलक झपकने का स्कोर **{_fmt(latest['eye_blink'])} / 100** है।\n"
        text += "\n"
    else:
        text += no_data_hint(language) + "\n\n"
    text += (
        "**डिजिटल आँखों के तनाव को कम करने के सुझाव**\n"
        "- **20-20-20 नियम** अपनाएँ: हर 20 मिनट में 20 फीट दूर किसी चीज़ को 20 सेकंड तक देखें।\n"
        "- पूरी तरह पलक झपकाएँ — स्क्रीन देखते समय लोग अक्सर आधी बार ही पलक झपकाते हैं।\n"
        "- स्क्रीन 50-70 सेमी दूर रखें, ऊपरी भाग आँख से थोड़ा नीचे हो।\n"
        "- चमक (ग्लेयर) कम करें, स्क्रीन की ब्राइटनेस कमरे की रोशनी से मिलाएँ और अक्षरों का आकार आरामदायक रखें।\n"
        "- **Exercises** पेज पर आँखों के व्यायाम करें। लगातार सूखापन, दर्द या दृष्टि में बदलाव हो तो नेत्र विशेषज्ञ से मिलें।"
    )
    return text
